import { redirect } from "next/navigation";

/** Short address for departments: /upload → the uploader. */
export default function UploadShortcut() {
    redirect("/admin/upload");
}
