#!/usr/bin/env node
/**
 * Knowledge-base coverage test: does the chatbot actually answer from each
 * department's documents?
 *
 * For every document in every store the chatbot reads:
 *   1. read a passage of it from its File Search store,
 *   2. have Gemini write one realistic student question that passage answers
 *      (plus the facts a correct answer must contain),
 *   3. ask that question to a LOCAL dev server (never production),
 *   4. grade the reply against the facts and sort any failure by cause.
 *
 * Questions are cached in kb-coverage-questions.json, so a re-run after a fix
 * or a knowledge-base upload asks the same questions: a before/after test.
 *
 *   pnpm dev   (with raised rate limits: launch config "utarchat-dev-eval")
 *   node scripts/kb-coverage.mjs                       # up to 6 docs per store
 *   node scripts/kb-coverage.mjs --per-store 0         # every document
 *   node scripts/kb-coverage.mjs --only "dgs|def"      # some units only
 *   node scripts/kb-coverage.mjs --new-questions       # regenerate questions
 *   node scripts/kb-coverage.mjs --rerun-failed        # keep last run's passes, re-ask the rest
 *
 * Output (next to the repo folder): kb-coverage-report.md, kb-coverage-results.json
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";
import { ORG_UNITS } from "../lib/orgUnits.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.resolve(ROOT, "..");
const args = process.argv.slice(2);
const opt = (name, fallback) => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : fallback;
};
const BASE = opt("--base", "http://localhost:3000").replace(/\/$/, "");
const PER_STORE = Number(opt("--per-store", "6"));
const ONLY = opt("--only", "");
const CONCURRENCY = Number(opt("--concurrency", "4"));
const NEW_QUESTIONS = args.includes("--new-questions");
const MODEL = "gemini-2.5-flash";
const MAX_Q = 250;
const RERUN_FAILED = args.includes("--rerun-failed");

if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
    console.error("Refusing to run against a non-local server: every question would be logged on production.");
    process.exit(1);
}

for (const line of fs.readFileSync(path.join(ROOT, ".env.local"), "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m) process.env[m[1]] ??= m[2].replace(/^"|"$/g, "");
}
const KEY = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey: KEY });

// ---- cost tracking (gemini-2.5-flash list price, RM4.70 per USD, errs high) ----
const RM_IN = 0.3 * 4.7 / 1e6, RM_OUT = 2.5 * 4.7 / 1e6;
let spendRm = 0;
const addUsage = (u) => { spendRm += (u?.promptTokenCount ?? 0) * RM_IN + ((u?.candidatesTokenCount ?? 0) + (u?.thoughtsTokenCount ?? 0)) * RM_OUT; };

async function withRetry(fn, tries = 3) {
    for (let i = 0; ; i++) {
        try { return await fn(); } catch (e) {
            if (i >= tries - 1) throw e;
            await new Promise((r) => setTimeout(r, 2000 * (i + 1)));
        }
    }
}

async function pool(items, n, fn) {
    const out = new Array(items.length);
    let next = 0;
    await Promise.all(Array.from({ length: n }, async () => {
        while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); }
    }));
    return out;
}

// ---- 1. documents in the stores the chatbot reads ----
async function listDocuments(store) {
    const docs = [];
    let token = "";
    do {
        const url = `https://generativelanguage.googleapis.com/v1beta/${store}/documents?pageSize=20${token ? `&pageToken=${token}` : ""}&key=${KEY}`;
        const r = await withRetry(() => fetch(url).then((x) => x.json()));
        docs.push(...(r.documents ?? []));
        token = r.nextPageToken ?? "";
    } while (token);
    return docs;
}

const isGarbled = (t) => t.length > 40 && (t.match(/'[^'\s]'/g) || []).length > t.length / 6;
const cleanTitle = (t) => String(t || "").replace(/\.(txt|md|pdf|docx?)$/i, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();

// Deterministic sample: the same documents every run.
function sample(list, n) {
    if (!n || list.length <= n) return list;
    const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
    return [...list].sort((a, b) => hash(a.displayName) - hash(b.displayName)).slice(0, n);
}

// ---- 2. a passage of the document, then one realistic question about it ----
async function passageOf(store, title) {
    const r = await withRetry(() => ai.models.generateContent({
        model: MODEL,
        contents: `Find the document titled "${cleanTitle(title)}" and summarise its main points.`,
        config: { tools: [{ fileSearch: { fileSearchStoreNames: [store] } }], maxOutputTokens: 300 },
    }));
    addUsage(r.usageMetadata);
    const chunks = (r.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [])
        .map((c) => c.retrievedContext)
        .filter((c) => c && c.title === title)
        .map((c) => c.text || "");
    return chunks.sort((a, b) => b.length - a.length)[0] ?? null;
}

async function writeQuestion(unit, title, passage) {
    const r = await withRetry(() => ai.models.generateContent({
        model: MODEL,
        contents: `You are testing a university chatbot for UTAR (Universiti Tunku Abdul Rahman, Malaysia).
Department / faculty that owns this document: ${unit.name}${unit.campus ? ` (${unit.campus} campus)` : ""}.
Document title: ${title}

<PASSAGE>
${passage.slice(0, 6000)}
</PASSAGE>

Write ONE question a real student or staff member would type into the chatbot that this passage answers.
- One sentence, under 200 characters, as people really ask. Do not mention the document title or "the document".
- Include the campus, faculty or programme in the question only if the answer depends on it.
- The answer must be a specific fact in the passage (a step, form, deadline, fee, rule, contact, place).
- If the passage has no useful fact for a student or staff member (a blank form, a table of contents, boilerplate), set skip = true.
Return JSON.`,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: "object",
                properties: {
                    skip: { type: "boolean" },
                    question: { type: "string" },
                    expectedFacts: { type: "array", items: { type: "string" }, description: "1-3 short facts a correct answer must contain" },
                },
                required: ["skip"],
            },
            maxOutputTokens: 2000,
        },
    }));
    addUsage(r.usageMetadata);
    return JSON.parse(r.text ?? "{}");
}

// ---- 3. ask the local chatbot ----
async function askBotOnce(question, i) {
    const t = Date.now();
    const res = await fetch(`${BASE}/api/chat`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-client-id": `kb-coverage-${i % 8}` },
        body: JSON.stringify({ message: question, history: [], sessionId: `kb-coverage-${Date.now()}-${i}`, language: "en", stream: false }),
    });
    const metrics = JSON.parse(res.headers.get("x-chat-metrics") || "{}");
    spendRm += ((metrics.inputTokens ?? 0) * RM_IN) + ((metrics.outputTokens ?? 0) * RM_OUT);
    const j = await res.json().catch(() => ({}));
    return { status: res.status, ms: Date.now() - t, agent: j.selectedAgentId ?? "", source: j.sourceMode ?? "", citations: j.citations ?? [], text: String(j.text ?? "") };
}

/** Ask, retrying once after 20 s when Gemini was briefly unavailable. */
async function askBot(question, i) {
    const first = await askBotOnce(question, i);
    if (!/temporarily unavailable/i.test(first.text)) return first;
    await new Promise((r) => setTimeout(r, 20000));
    return askBotOnce(question, i + 1000);
}

// ---- 4. grade ----
async function grade(question, facts, answer) {
    const r = await withRetry(() => ai.models.generateContent({
        model: MODEL,
        contents: `Grade a chatbot answer.
Question: ${question}
Facts a correct answer must contain:
${facts.map((f) => `- ${f}`).join("\n")}

<ANSWER>
${answer.slice(0, 5000)}
</ANSWER>

verdict:
- "correct": contains all the facts (wording may differ)
- "partial": some facts, or right direction but key detail missing
- "wrong": contradicts the facts, or answers a different question
- "no_answer": says it does not know / only refers the user elsewhere without the facts
Return JSON.`,
        config: {
            responseMimeType: "application/json",
            responseSchema: { type: "object", properties: { verdict: { type: "string", enum: ["correct", "partial", "wrong", "no_answer"] }, missing: { type: "string" } }, required: ["verdict"] },
            maxOutputTokens: 1000,
        },
    }));
    addUsage(r.usageMetadata);
    return JSON.parse(r.text ?? "{}");
}

/** Why a case failed, in the order we would fix things. */
function cause(c) {
    if (c.verdict === "correct") return "ok";
    if (c.docUnreadable) return "document unreadable";
    if (c.bot.status !== 200) return `chatbot error ${c.bot.status}`;
    if (/temporarily unavailable/i.test(c.bot.text || "")) return "Gemini outage during test (not a chatbot fault)";
    const shortcut = ["officialSchedule", "staffDirectory", "none", "generalWeb"].includes(c.bot.source);
    if (shortcut && !c.citedDoc) return `shortcut took over (${c.bot.source})`;
    if (!c.ownerUnits.includes(c.bot.agent) && !c.citedDoc) return "wrong department";
    if (!c.citedDoc) return "right department, document not found";
    return "document found, answer incomplete";
}

// ---- main ----
const units = ORG_UNITS.filter((u) => u.enabledForChat && u.storeResourceIds?.length && (!ONLY || new RegExp(ONLY, "i").test(u.id)));
const qPath = path.join(OUT_DIR, "kb-coverage-questions.json");
const qCache = !NEW_QUESTIONS && fs.existsSync(qPath) ? JSON.parse(fs.readFileSync(qPath, "utf8")) : {};

console.log(`Listing documents in ${units.length} units...`);
const allDocs = []; // { unit, store, title }
const ownersByTitle = new Map();
for (const unit of ORG_UNITS.filter((u) => u.enabledForChat && u.storeResourceIds?.length)) {
    for (const store of unit.storeResourceIds) {
        const docs = await listDocuments(store);
        for (const d of docs) {
            const key = cleanTitle(d.displayName).toLowerCase();
            ownersByTitle.set(key, [...new Set([...(ownersByTitle.get(key) ?? []), unit.id])]);
        }
        if (units.includes(unit)) for (const d of sample(docs, PER_STORE)) allDocs.push({ unit, store, title: d.displayName });
    }
}
console.log(`${allDocs.length} documents to test.`);
const prevPath0 = path.join(OUT_DIR, "kb-coverage-results.json");
const prevByKey = new Map(fs.existsSync(prevPath0) ? JSON.parse(fs.readFileSync(prevPath0, "utf8")).cases.map((c) => [`${c.unitId}|${c.title}`, c]) : []);

const cases = await pool(allDocs, CONCURRENCY, async ({ unit, store, title }, i) => {
    const cacheKey = `${store}|${title}`;
    let q = qCache[cacheKey];
    if (q?.question && q.question.length > MAX_Q) q = null;
    const prevCase = RERUN_FAILED ? prevByKey.get(`${unit.id}|${title}`) : null;
    if (prevCase && (prevCase.verdict === "correct" || prevCase.verdict === "unreadable")) return prevCase;
    try {
        if (!q) {
            const passage = await passageOf(store, title);
            if (!passage) q = { status: "unretrievable" };
            else if (isGarbled(passage)) q = { status: "unreadable", sample: passage.slice(0, 120) };
            else {
                let g = await writeQuestion(unit, title, passage);
                // The writer sometimes loops; a real user question is short.
                if (g.question && g.question.length > MAX_Q) g = await writeQuestion(unit, title, passage);
                q = g.skip || !g.question || g.question.length > MAX_Q ? { status: "skipped" } : { status: "ok", question: g.question.trim(), expectedFacts: g.expectedFacts ?? [] };
            }
            qCache[cacheKey] = q;
        }
        const base = { unitId: unit.id, unitName: unit.shortLabel, title, ownerUnits: ownersByTitle.get(cleanTitle(title).toLowerCase()) ?? [unit.id] };
        if (q.status === "unreadable") return { ...base, verdict: "unreadable", docUnreadable: true, cause: "document unreadable", bot: {} };
        if (q.status === "unretrievable") return { ...base, verdict: "unretrievable", cause: "document never retrieved", bot: {} };
        if (q.status !== "ok") return { ...base, verdict: "skipped", cause: "skipped", bot: {} };
        const bot = await askBot(q.question, i);
        const citedDoc = bot.citations.some((c) => cleanTitle(c).toLowerCase() === cleanTitle(title).toLowerCase());
        const g = bot.status === 200 ? await grade(q.question, q.expectedFacts, bot.text) : { verdict: "wrong", missing: `HTTP ${bot.status}` };
        const c = { ...base, question: q.question, expectedFacts: q.expectedFacts, bot, citedDoc, verdict: g.verdict, missing: g.missing ?? "" };
        c.cause = cause(c);
        process.stdout.write(`${c.verdict === "correct" ? "✓" : "✗"} ${unit.id.padEnd(18)} ${c.cause.padEnd(38)} ${q.question.slice(0, 70)}\n`);
        return c;
    } catch (e) {
        return { unitId: unit.id, unitName: unit.shortLabel, title, verdict: "error", cause: `test error: ${String(e?.message || e).slice(0, 80)}`, bot: {} };
    }
});
fs.writeFileSync(qPath, JSON.stringify(qCache, null, 1));

// ---- report ----
const prevPath = path.join(OUT_DIR, "kb-coverage-results.json");
const prev = fs.existsSync(prevPath) ? JSON.parse(fs.readFileSync(prevPath, "utf8")) : null;
fs.writeFileSync(prevPath, JSON.stringify({ at: new Date().toISOString(), cases }, null, 1));

const tested = cases.filter((c) => !["skipped", "error"].includes(c.verdict));
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
const correct = tested.filter((c) => c.verdict === "correct").length;
const byCause = {};
for (const c of tested) if (c.cause !== "ok") (byCause[c.cause] ??= []).push(c);

const lines = [];
lines.push(`# Knowledge-base coverage test`, "");
lines.push(`${new Date().toISOString()} · ${tested.length} documents tested (${cases.length - tested.length} skipped: no student-facing fact or test error) · est. cost RM${spendRm.toFixed(2)}`, "");
lines.push(`**${correct} of ${tested.length} answered correctly (${pct(correct, tested.length)}%).**`, "");
if (prev) {
    const before = new Map(prev.cases.map((c) => [`${c.unitId}|${c.title}`, c.verdict]));
    const fixed = tested.filter((c) => c.verdict === "correct" && before.has(`${c.unitId}|${c.title}`) && before.get(`${c.unitId}|${c.title}`) !== "correct");
    const broke = tested.filter((c) => c.verdict !== "correct" && before.get(`${c.unitId}|${c.title}`) === "correct");
    lines.push(`Compared with the previous run (${prev.at}): **${fixed.length} now correct, ${broke.length} no longer correct.**`, "");
    for (const c of broke) lines.push(`- ⚠️ ${c.unitId}: ${c.question ?? c.title} (${c.cause})`);
    if (broke.length) lines.push("");
}
lines.push(`## Why answers failed`, "");
lines.push(`| Cause | Cases | What fixes it |`, `|---|---|---|`);
const FIX = {
    "document unreadable": "Re-upload the original file (content)",
    "document never retrieved": "Check the document: empty, scanned image or corrupted (content)",
    "wrong department": "Routing (chatbot)",
    "right department, document not found": "Search / document quality (chatbot + content)",
    "document found, answer incomplete": "Answer step, or the document lacks the detail (chatbot)",
};
for (const [k, v] of Object.entries(byCause).sort((a, b) => b[1].length - a[1].length)) {
    lines.push(`| ${k} | ${v.length} | ${FIX[k] ?? (k.startsWith("shortcut") ? "Shortcut fires on keywords (chatbot)" : "")} |`);
}
lines.push("", `## By department`, "", `| Unit | Tested | Correct | Main problem |`, `|---|---|---|---|`);
const units2 = [...new Set(tested.map((c) => c.unitId))];
const rows = units2.map((u) => {
    const cs = tested.filter((c) => c.unitId === u);
    const ok = cs.filter((c) => c.verdict === "correct").length;
    const causes = {};
    for (const c of cs) if (c.cause !== "ok") causes[c.cause] = (causes[c.cause] ?? 0) + 1;
    const main = Object.entries(causes).sort((a, b) => b[1] - a[1])[0];
    return { u, n: cs.length, ok, main: main ? `${main[0]} (${main[1]})` : "" };
}).sort((a, b) => a.ok / a.n - b.ok / b.n);
for (const r of rows) lines.push(`| ${r.u} | ${r.n} | ${r.ok} (${pct(r.ok, r.n)}%) | ${r.main} |`);
lines.push("", `## Failed cases`, "");
for (const [k, v] of Object.entries(byCause).sort((a, b) => b[1].length - a[1].length)) {
    lines.push(`### ${k} (${v.length})`, "");
    for (const c of v) {
        lines.push(`- **${c.unitId}** · ${c.title}`);
        if (c.question) lines.push(`  - Asked: “${c.question}” → ${c.bot.agent || "?"} · ${c.bot.source || "?"} · ${c.verdict}${c.missing ? ` · missing: ${c.missing}` : ""}`);
    }
    lines.push("");
}
fs.writeFileSync(path.join(OUT_DIR, "kb-coverage-report.md"), lines.join("\n"));
console.log(`\n${correct}/${tested.length} correct. Est. cost RM${spendRm.toFixed(2)}. Report: ${path.join(OUT_DIR, "kb-coverage-report.md")}`);
