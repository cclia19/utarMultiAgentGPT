/**
 * Re-routing by evidence.
 *
 * The router picks a department from the question alone. When that
 * department's documents do not answer, the answer used to go straight to the
 * web, even when another department's documents had it (a DSA society rule
 * routed to General, a CFS deadline routed to the Registrar). This asks every
 * other store, in parallel, whether its documents answer the question, and
 * returns the department(s) whose documents do. The caller then answers again
 * as that department.
 *
 * Gemini File Search takes at most 5 stores per request, and every probe
 * pays for the passages it retrieves (~25k tokens), so probing all ~44 stores
 * cost about RM0.40 per question. Instead one cheap call without retrieval
 * picks the 5 departments most likely to own the answer, and one probe checks
 * those. A probe replies FOUND / NOT_FOUND; the store each retrieved passage
 * came from is in the grounding metadata.
 */
import type { GoogleGenAI } from "@google/genai";
import { getChatEnabledOrgUnits, type OrgUnit } from "./orgUnits.ts";

export const MAX_STORES_PER_REQUEST = 5;

/** Groups of at most `size`, in order. Pure. */
export function batches<T>(items: T[], size = MAX_STORES_PER_REQUEST): T[][] {
    const out: T[][] = [];
    for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
    return out;
}

/** Store -> unit. A store shared by several units maps to the first one. */
export function storeOwners(units: OrgUnit[] = getChatEnabledOrgUnits()): Map<string, OrgUnit> {
    const map = new Map<string, OrgUnit>();
    for (const u of units) for (const s of u.storeResourceIds ?? []) if (!map.has(s)) map.set(s, u);
    return map;
}

/**
 * Units ranked by how many passages that answer the question came from their
 * stores. Pure: `found` is one entry per probe that said FOUND.
 */
export function rankOwners(found: Array<{ stores: string[] }>, owners: Map<string, OrgUnit>): OrgUnit[] {
    const score = new Map<string, number>();
    for (const f of found) for (const s of f.stores) score.set(s, (score.get(s) ?? 0) + 1);
    const units = new Map<string, { unit: OrgUnit; n: number }>();
    for (const [store, n] of score) {
        const unit = owners.get(store);
        if (!unit) continue;
        const prev = units.get(unit.id);
        units.set(unit.id, { unit, n: (prev?.n ?? 0) + n });
    }
    return [...units.values()].sort((a, b) => b.n - a.n).map((x) => x.unit);
}

const PROBE_INSTRUCTION =
    "Use File Search. If the retrieved documents state the answer to the user's question, reply FOUND: followed by the answer in one sentence. Otherwise reply exactly NOT_FOUND. Do not use outside knowledge.";

/**
 * Departments (other than the excluded stores) whose documents answer the
 * question, best first. Empty when none do or the probes time out.
 */
/** The units' list for the candidate picker: one line each. Pure. */
export function unitCatalog(units: OrgUnit[]): string {
    return units
        .map((u) => `${u.id}: ${u.name}${u.campus ? ` (${u.campus})` : ""}${u.aliases?.length ? ` [${u.aliases.slice(0, 8).join(", ")}]` : ""}`)
        .join("\n");
}

/** Unit ids named in the picker's reply, known units only, in order. Pure. */
export function parsePickedIds(reply: string, units: OrgUnit[], max = MAX_STORES_PER_REQUEST): string[] {
    const known = new Set(units.map((u) => u.id));
    const ids = String(reply || "").toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) ?? [];
    return [...new Set(ids.filter((id) => known.has(id)))].slice(0, max);
}

async function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
    return Promise.race([p, new Promise<null>((resolve) => setTimeout(() => resolve(null), ms))]).catch(() => null);
}

/**
 * Departments (other than the excluded stores) whose documents answer the
 * question, best first. Empty when none do or the calls time out.
 */
export async function findOwnersByEvidence(params: {
    ai: GoogleGenAI;
    model: string;
    question: string;
    excludeStores: string[];
    timeoutMs?: number;
}): Promise<OrgUnit[]> {
    const { ai, model, question, excludeStores, timeoutMs = 8000 } = params;
    const owners = storeOwners();
    const candidates = [...new Map([...owners].filter(([s]) => !excludeStores.includes(s)).map(([, u]) => [u.id, u])).values()];
    if (!candidates.length) return [];

    // 1. Which departments would hold this in their documents? (no retrieval)
    const pick: any = await withTimeout(
        ai.models.generateContent({
            model,
            contents: `UTAR (Universiti Tunku Abdul Rahman) departments and faculties:\n${unitCatalog(candidates)}\n\nQuestion: ${question}\n\nList the ids of up to ${MAX_STORES_PER_REQUEST} departments or faculties whose own documents (procedures, forms, handbooks, FAQs) most likely answer this question, most likely first. Reply with the ids only, comma separated.`,
            config: { maxOutputTokens: 100, temperature: 0, thinkingConfig: { thinkingBudget: 0 } },
        }),
        timeoutMs
    );
    const picked = parsePickedIds(pick?.text ?? "", candidates);
    const stores = [...new Set(picked.flatMap((id) => candidates.find((u) => u.id === id)?.storeResourceIds ?? []))]
        .filter((s) => !excludeStores.includes(s))
        .slice(0, MAX_STORES_PER_REQUEST);
    if (!stores.length) return [];

    // 2. Do their documents answer it? (one File Search call)
    const r: any = await withTimeout(
        ai.models.generateContent({
            model,
            contents: question,
            config: {
                systemInstruction: PROBE_INSTRUCTION,
                tools: [{ fileSearch: { fileSearchStoreNames: stores } } as any],
                maxOutputTokens: 200,
                temperature: 0,
                thinkingConfig: { thinkingBudget: 0 },
            },
        }),
        timeoutMs
    );
    if (!r || !/^FOUND\b/i.test(String(r.text ?? "").trim())) return [];
    const used = (r.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [])
        .map((c: any) => c?.retrievedContext?.fileSearchStore)
        .filter((s: unknown): s is string => typeof s === "string" && stores.includes(s));
    return rankOwners(used.length ? [{ stores: used }] : [], owners);
}
