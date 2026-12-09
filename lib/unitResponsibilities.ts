/**
 * What each unit handles, drafted from its official website and its
 * knowledge-base document titles by scripts/build-responsibilities.mjs and
 * confirmed by the unit (see department-responsibilities-review.md). The
 * router reads it so it routes on facts rather than guesses.
 */
import data from "./unitResponsibilities.json" with { type: "json" };

type Entry = { handles: string[]; confirmed?: boolean };
const UNITS = (data as { units: Record<string, Entry> }).units;

/** The unit's "handles" phrases, or [] when none are recorded. */
export function unitHandles(unitId: string): string[] {
    return UNITS[unitId]?.handles ?? [];
}
