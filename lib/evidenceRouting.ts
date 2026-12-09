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
 * Gemini File Search takes at most 5 stores per request, so the stores are
 * probed in groups of 5. A probe is a short File Search call that replies
 * FOUND / NOT_FOUND; the store each retrieved passage came from is in the
 * grounding metadata.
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
export async function findOwnersByEvidence(params: {
    ai: GoogleGenAI;
    model: string;
    question: string;
    excludeStores: string[];
    timeoutMs?: number;
}): Promise<OrgUnit[]> {
    const { ai, model, question, excludeStores, timeoutMs = 10000 } = params;
    const owners = storeOwners();
    const stores = [...owners.keys()].filter((s) => !excludeStores.includes(s));
    if (!stores.length) return [];

    const probe = async (group: string[]): Promise<{ stores: string[] } | null> => {
        const call = ai.models.generateContent({
            model,
            contents: question,
            config: {
                systemInstruction: PROBE_INSTRUCTION,
                tools: [{ fileSearch: { fileSearchStoreNames: group } } as any],
                maxOutputTokens: 200,
                temperature: 0,
                thinkingConfig: { thinkingBudget: 0 },
            },
        });
        const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs));
        try {
            const r: any = await Promise.race([call, timeout]);
            if (!r) return null;
            const text = String(r.text ?? "").trim();
            if (!/^FOUND\b/i.test(text)) return null;
            const used = (r.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [])
                .map((c: any) => c?.retrievedContext?.fileSearchStore)
                .filter((s: unknown): s is string => typeof s === "string" && group.includes(s));
            return used.length ? { stores: used } : null;
        } catch {
            return null;
        }
    };

    const results = await Promise.all(batches(stores).map(probe));
    return rankOwners(results.filter((r): r is { stores: string[] } => r !== null), owners);
}
