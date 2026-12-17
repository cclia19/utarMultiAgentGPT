import path from "node:path";
import { getSql } from "@/lib/analytics/db";
import { FileFeedbackStore, PostgresFeedbackStore, type FeedbackStore } from "./feedback.ts";

/** The feedback store: Postgres, or a local JSON file when `next dev` runs without a database. */
export function feedbackStore(): FeedbackStore | null {
    const sql = getSql();
    if (sql) return new PostgresFeedbackStore(sql);
    if (process.env.NODE_ENV !== "production") return new FileFeedbackStore(path.resolve(process.cwd(), "../feedback-local.json"));
    return null;
}

/** Where the admin reviews feedback; used in the daily email. */
export const FEEDBACK_ADMIN_URL = "https://chat.utar.edu.my/admin/feedback";
