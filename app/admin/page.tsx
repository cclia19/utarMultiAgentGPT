import { redirect } from "next/navigation";

/** /admin → the usage dashboard (the uploader is at /upload). */
export default function AdminHome() {
    redirect("/admin/analytics");
}
