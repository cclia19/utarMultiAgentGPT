// The "When does the … trimester start?" starter question names the next UTAR intake,
// so it never goes stale. UTAR has three intakes a year: January, June and October.
// The question keeps naming an intake until one month after it starts, then moves on.

import type { Lang } from "./i18n.ts";

const INTAKE_MONTHS = [1, 6, 10];
const KEEP_MONTHS_AFTER_START = 1;
const MYT_OFFSET_MS = 8 * 60 * 60 * 1000;

const MONTH_NAMES: Record<"en" | "ms", string[]> = {
    en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    ms: ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"],
};

export function upcomingIntake(now: Date = new Date()): { year: number; month: number } {
    const myt = new Date(now.getTime() + MYT_OFFSET_MS);
    const year = myt.getUTCFullYear();
    const month = myt.getUTCMonth() + 1;
    for (const y of [year, year + 1]) {
        for (const m of INTAKE_MONTHS) {
            // Months since this intake started; negative means it is still ahead.
            const since = (year - y) * 12 + (month - m);
            if (since < KEEP_MONTHS_AFTER_START) return { year: y, month: m };
        }
    }
    return { year: year + 1, month: INTAKE_MONTHS[0] };
}

export function trimesterLabel(lang: Lang, now: Date = new Date()): string {
    const { year, month } = upcomingIntake(now);
    if (lang === "zh") return `${year}年${month}月`;
    return `${MONTH_NAMES[lang][month - 1]} ${year}`;
}

/** Replaces "{trimester}" in starter questions with the upcoming intake. */
export function fillTrimester<T extends { text: string }>(starters: T[], lang: Lang, now: Date = new Date()): T[] {
    const label = trimesterLabel(lang, now);
    return starters.map((s) => (s.text.includes("{trimester}") ? { ...s, text: s.text.replace("{trimester}", label) } : s));
}
