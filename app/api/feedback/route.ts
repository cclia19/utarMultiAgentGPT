import { NextRequest, NextResponse, after } from "next/server";
import { clientIp, hashIp } from "@/lib/abuse/guard";
import { currentEnv } from "@/lib/analytics/db";
import { LIMITS, sanitizeFeedback } from "@/lib/feedback";
import { feedbackStore } from "@/lib/feedbackServer";

const LEGACY_SHEET_WEBHOOK =
    "https://script.google.com/macros/s/AKfycbwdhB0g2hJ5nz8YamUr9VGZLGPbVRueEM8ak8EQOrlqavmWU5s21A_xuzhEf5jpM_4u/exec";

/**
 * A thumbs up / down from the chat page.
 *
 * Stored in Postgres (reviewed at /admin/feedback); a copy still goes to the
 * Google Sheet. Size- and rate-limited per visitor so a script cannot flood
 * the database, the Sheet or Drive.
 */
export async function POST(req: NextRequest) {
    const raw = await req.text().catch(() => "");
    if (raw.length > LIMITS.bodyChars) return NextResponse.json({ error: "Feedback is too large." }, { status: 413 });
    let body: any;
    try {
        body = JSON.parse(raw);
    } catch {
        return NextResponse.json({ error: "Invalid feedback." }, { status: 400 });
    }
    const clean = sanitizeFeedback(body);
    if ("error" in clean) return NextResponse.json({ error: clean.error }, { status: 400 });

    const ipHash = hashIp(clientIp(req.headers));
    const store = feedbackStore();
    let id: number | null = null;
    if (store) {
        try {
            const [tenMin, day] = await Promise.all([store.recentFrom(ipHash, 10), store.recentFrom(ipHash, 24 * 60)]);
            if (tenMin >= LIMITS.perTenMinutes || day >= LIMITS.perDay)
                return NextResponse.json({ error: "Thanks! You've sent a lot of feedback already. Please try again later." }, { status: 429 });
            id = await store.add(clean.input, { env: currentEnv(), ipHash, screenshot: clean.screenshot });
        } catch (err) {
            // Still forward to the Sheet so the feedback is not lost.
            console.error("[feedback] could not store feedback:", (err as Error)?.message);
        }
    }

    // Copy to the Google Sheet. GOOGLE_SHEETS_WEBHOOK_URL=off keeps local tests out of it.
    const configured = (process.env.GOOGLE_SHEETS_WEBHOOK_URL || "").trim();
    const webhook = configured.toLowerCase() === "off" ? "" : configured || LEGACY_SHEET_WEBHOOK;
    if (webhook) {
        const i = clean.input;
        after(() =>
            fetch(webhook, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: id ? `fb_${id}` : `fb_${Date.now()}`,
                    timestamp: new Date().toISOString(),
                    userQuery: i.question,
                    responseText: i.answer,
                    selectedAgentId: i.agentId,
                    selectedAgentLabel: i.agentLabel,
                    storeDisplayName: i.storeName,
                    sourceMode: i.sourceMode,
                    citations: i.citations,
                    rating: i.rating,
                    comment: i.comment,
                    screenshotBase64: clean.screenshot ?? "",
                }),
                signal: AbortSignal.timeout(15000),
            })
                .then((r) => {
                    if (!r.ok) console.warn(`[feedback] Sheet copy failed: HTTP ${r.status}`);
                })
                .catch((err) => console.warn("[feedback] Sheet copy failed:", err?.message))
        );
    }

    if (!id && !webhook) return NextResponse.json({ error: "Feedback could not be saved." }, { status: 503 });
    return NextResponse.json({ success: true, id });
}
