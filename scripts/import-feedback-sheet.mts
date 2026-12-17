/**
 * One-off: copy the old "UTARCHAT Feedback" Google Sheet into the feedback table.
 *
 *   node scripts/import-feedback-sheet.mts <sheet.csv> [links.json] [--apply | --local]
 *
 * sheet.csv  : the Sheet exported as CSV (File > Download > CSV).
 * links.json : optional { "<sheet row number>": "<Drive screenshot URL>" }; the CSV
 *              export drops the "View Visual Proof" hyperlinks.
 * --local writes to ../feedback-local.json (the local server's store without a database).
 * Without --apply or --local it only prints what it would import. Safe to re-run: rows
 * already imported are skipped. Reads DATABASE_URL from .env.local (never printed).
 */
import fs from "node:fs";
import { createHash } from "node:crypto";
import postgres from "postgres";
import { FileFeedbackStore, PostgresFeedbackStore, sanitizeFeedback, type FeedbackStatus, type ImportRow } from "../lib/feedback.ts";

const [csvPath, maybeLinks, ...flags] = process.argv.slice(2).filter(Boolean);
const apply = [maybeLinks, ...flags].includes("--apply");
const local = [maybeLinks, ...flags].includes("--local");
const linksPath = maybeLinks && !maybeLinks.startsWith("--") ? maybeLinks : null;
if (!csvPath) {
    console.error("usage: node scripts/import-feedback-sheet.mts <sheet.csv> [links.json] [--apply]");
    process.exit(1);
}

/** RFC 4180 CSV (quoted fields may hold commas, quotes and newlines). */
function parseCsv(text: string): string[][] {
    const rows: string[][] = [];
    let row: string[] = [];
    let cell = "";
    let quoted = false;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (quoted) {
            if (c === '"' && text[i + 1] === '"') (cell += '"'), i++;
            else if (c === '"') quoted = false;
            else cell += c;
        } else if (c === '"') quoted = true;
        else if (c === ",") row.push(cell), (cell = "");
        else if (c === "\n" || c === "\r") {
            if (c === "\r" && text[i + 1] === "\n") i++;
            row.push(cell), rows.push(row), (row = []), (cell = "");
        } else cell += c;
    }
    if (cell || row.length) row.push(cell), rows.push(row);
    return rows;
}

const rows = parseCsv(fs.readFileSync(csvPath, "utf8"));
const header = rows[0].map((h) => h.trim());
const col = (name: string) => {
    const i = header.indexOf(name);
    if (i < 0) throw new Error(`Column "${name}" not found in ${header.join(", ")}`);
    return i;
};
const C = {
    at: col("Timestamp"), q: col("User Query"), a: col("Chatbot Response"), agent: col("Assigned Assistant"), store: col("Target Vector Store"),
    mode: col("Source Mode"), cites: col("Citations"), rating: col("Rating"), comment: col("Student Comment"),
};
// The last two columns were added by hand: a category ("Testing", "Pending Review", ...) and Solved / Unsolved.
const catCol = col("Status");
const solvedCol = catCol + 1;
const links: Record<string, string> = linksPath ? JSON.parse(fs.readFileSync(linksPath, "utf8")) : {};

const out: ImportRow[] = [];
rows.slice(1).forEach((r, i) => {
    const sheetRow = i + 2;
    if (!r[C.at]?.trim()) return;
    const clean = sanitizeFeedback({
        rating: r[C.rating], userQuery: r[C.q], responseText: r[C.a], comment: r[C.comment], selectedAgentLabel: r[C.agent],
        storeDisplayName: r[C.store], sourceMode: r[C.mode], citations: (r[C.cites] || "").split(",").map((s) => s.trim()),
    });
    if ("error" in clean) return console.warn(`row ${sheetRow} skipped: ${clean.error}`);
    const category = (r[catCol] || "").trim();
    const solved = /^solved$/i.test((r[solvedCol] || "").trim());
    const status: FeedbackStatus = /^(testing|false positive)$/i.test(category) ? "ignored" : solved ? "resolved" : "open";
    const createdAt = new Date(r[C.at].trim()).toISOString();
    out.push({
        ...clean.input,
        agentId: "",
        createdAt,
        env: "production",
        status,
        note: category && !/^pending review$/i.test(category) ? `Sheet category: ${category}` : "",
        screenshotUrl: links[String(sheetRow)] ?? null,
        importKey: "sheet:" + createHash("sha256").update(`${createdAt}|${r[C.q]}|${r[C.comment]}`).digest("hex").slice(0, 32),
    });
});

const by = (k: (r: ImportRow) => string) => out.reduce<Record<string, number>>((m, r) => ((m[k(r)] = (m[k(r)] || 0) + 1), m), {});
console.log(`${out.length} rows read. Ratings:`, by((r) => r.rating), "Status:", by((r) => r.status), `Screenshots: ${out.filter((r) => r.screenshotUrl).length}`);
console.log(`Dates: ${out[0]?.createdAt} to ${out.at(-1)?.createdAt}`);

if (local) {
    const added = await new FileFeedbackStore(new URL("../../feedback-local.json", import.meta.url).pathname).importRows(out);
    console.log(`Imported ${added} rows into the local test file.`);
    process.exit(0);
}
if (!apply) {
    console.log("Dry run. Add --apply to import into the database, or --local for the local test file.");
    process.exit(0);
}
const env = fs.readFileSync(new URL("../.env.local", import.meta.url), "utf8");
const url = /^DATABASE_URL="?([^"\n]+)"?/m.exec(env)?.[1];
if (!url) throw new Error("DATABASE_URL not found in .env.local");
const sql = postgres(url, { ssl: "require", max: 1, prepare: false, onnotice: () => {} });
const added = await new PostgresFeedbackStore(sql).importRows(out);
console.log(`Imported ${added} new rows (${out.length - added} were already there).`);
await sql.end();
