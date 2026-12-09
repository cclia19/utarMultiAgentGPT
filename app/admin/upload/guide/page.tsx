import Link from "next/link";
import UploadGuide from "../Guide";

/** The upload guide, readable without signing in. */
export default function GuidePage() {
    return (
        <div className="min-h-screen bg-zinc-50 px-4 py-8 text-zinc-800">
            <div className="mx-auto max-w-5xl space-y-4">
                <UploadGuide />
                <div className="text-center">
                    <Link href="/admin/upload" className="inline-block rounded-lg bg-zinc-900 px-4 py-2 text-sm text-white">
                        Go to the uploader and sign in
                    </Link>
                </div>
            </div>
        </div>
    );
}
