/**
 * A short wait-and-retry for Gemini's momentary "too busy" errors (per-minute
 * quota, overload). At a launch many students ask in the same minute; without
 * this, one busy second turned into "UTARCHAT is temporarily unavailable".
 * Errors a retry cannot fix (no credit, daily quota, bad key) fail at once.
 *
 * Pure apart from the wait, unit tested.
 */
export const RETRY_DELAYS_MS = [1200, 3000];

export function isMomentary(error: unknown): boolean {
    const e = error as any;
    const msg = String(e?.message || "");
    const status = Number(e?.status ?? e?.code) || Number(msg.match(/"code"\s*:\s*(\d{3})/)?.[1]);
    if (status === 503 || status === 500) return true;
    if (status !== 429) return false;
    return !/per\s?day|credit|billing|prepa(y|id)|depleted|spend(ing)? cap/i.test(msg);
}

export async function withMomentaryRetry<T>(
    call: () => Promise<T>,
    wait: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
    jitter: () => number = Math.random
): Promise<T> {
    for (let i = 0; ; i++) {
        try {
            return await call();
        } catch (error) {
            if (i >= RETRY_DELAYS_MS.length || !isMomentary(error)) throw error;
            await wait(RETRY_DELAYS_MS[i] + Math.round(jitter() * 800));
        }
    }
}
