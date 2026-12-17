import { NextRequest, NextResponse } from "next/server";
import { sendAlert } from "@/lib/abuse/alert";
import { malaysiaDay } from "@/lib/abuse/checks";
import { getAbuseStore } from "@/lib/abuse/store";
import { feedbackDigest } from "@/lib/feedback";
import { FEEDBACK_ADMIN_URL, feedbackStore } from "@/lib/feedbackServer";

export const dynamic = "force-dynamic";

/**
 * Daily email to the dev team listing the last 24 hours' thumbs-down feedback
 * on the live site. Run by Vercel Cron (vercel.json) at 9 am Malaysia time.
 *
 * With CRON_SECRET set, only Vercel's scheduler can call it. Either way it
 * sends at most one email a day and nothing when there is no new feedback.
 */
export async function GET(req: NextRequest) {
    const secret = process.env.CRON_SECRET;
    if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if ((process.env.VERCEL_ENV || "development") !== "production") return NextResponse.json({ skipped: "not the live site" });

    const store = feedbackStore();
    if (!store) return NextResponse.json({ skipped: "no database" });
    const since = Date.now() - 24 * 60 * 60 * 1000;
    const recent = (await store.list({ env: "production", limit: 500 })).filter((r) => r.source === "chat" && Date.parse(r.createdAt) > since);
    const counts = await store.counts("production");
    const digest = feedbackDigest(recent, { likes: recent.filter((r) => r.rating === "like").length, open: counts.open, adminUrl: FEEDBACK_ADMIN_URL });
    if (!digest) return NextResponse.json({ sent: false, reason: "no new thumbs-down" });

    const day = malaysiaDay();
    const first = (await getAbuseStore()?.claimAlert(day, "feedback_digest").catch(() => true)) ?? true;
    if (!first) return NextResponse.json({ sent: false, reason: "already sent today" });
    await sendAlert(digest.subject, digest.text);
    return NextResponse.json({ sent: true, dislikes: recent.filter((r) => r.rating === "dislike").length });
}
