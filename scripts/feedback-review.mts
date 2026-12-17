/**
 * Print the live site's feedback from the last N days as Markdown, for the
 * weekly review (a scheduled Claude task reads this and drafts fixes).
 *
 *   node scripts/feedback-review.mts [days=7]
 *
 * Read-only. Reads DATABASE_URL from .env.local (never printed).
 */
import fs from "node:fs";
import postgres from "postgres";
import { PostgresFeedbackStore } from "../lib/feedback.ts";

const days = Math.max(1, Number(process.argv[2]) || 7);
const env = fs.readFileSync(new URL("../.env.local", import.meta.url), "utf8");
const url = /^DATABASE_URL="?([^"\n]+)"?/m.exec(env)?.[1];
if (!url) throw new Error("DATABASE_URL not found in .env.local");
const sql = postgres(url, { ssl: "require", max: 1, prepare: false, onnotice: () => {} });
const store = new PostgresFeedbackStore(sql);

const since = Date.now() - days * 86_400_000;
const all = await store.list({ env: "production", limit: 1000 });
const recent = all.filter((r) => Date.parse(r.createdAt) > since);
const openOlder = all.filter((r) => r.rating === "dislike" && r.status === "open" && Date.parse(r.createdAt) <= since);
const counts = await store.counts("production");
await sql.end();

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n) + " […]" : s);
const block = (r: (typeof all)[number]) =>
    [
        `### #${r.id} ${r.rating === "dislike" ? "👎" : "👍"} ${r.createdAt.slice(0, 16).replace("T", " ")} UTC · ${r.agentLabel || r.agentId} · ${r.sourceMode} · status: ${r.status}`,
        `**Question:** ${r.question}`,
        `**Comment:** ${r.comment || "(none)"}`,
        r.note ? `**Admin note:** ${r.note}` : "",
        r.citations.length ? `**Sources:** ${r.citations.join("; ")}` : "",
        "**Answer:**",
        "```",
        clip(r.answer, 2500),
        "```",
    ]
        .filter(Boolean)
        .join("\n");

console.log(`# UTARCHAT feedback, last ${days} days (live site)\n`);
console.log(`- Thumbs-down: ${recent.filter((r) => r.rating === "dislike").length}; thumbs-up: ${recent.filter((r) => r.rating === "like").length}`);
console.log(`- Open thumbs-down overall: ${counts.open} (${openOlder.length} older than ${days} days)\n`);
console.log(`## Thumbs-down this period\n`);
console.log(recent.filter((r) => r.rating === "dislike").map(block).join("\n\n") || "(none)");
console.log(`\n## Older thumbs-down still open\n`);
console.log(openOlder.map(block).join("\n\n") || "(none)");
console.log(`\n## Thumbs-up this period (questions only)\n`);
console.log(recent.filter((r) => r.rating === "like").map((r) => `- ${r.question} (${r.agentLabel || r.agentId})`).join("\n") || "(none)");
