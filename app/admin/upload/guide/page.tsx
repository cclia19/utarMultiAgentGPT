import Link from "next/link";
import UploadGuide from "../Guide";

/** The upload guide, readable without signing in. */
export default function GuidePage() {
    return (
        <div className="min-h-screen bg-slate-100 px-4 py-8 text-slate-800">
            <div className="mx-auto max-w-5xl space-y-4">
                <UploadGuide />
                <div className="text-center">
                    <Link href="/upload" className="inline-block rounded-lg bg-utar-navy px-4 py-2 text-sm text-white">
                        Go to the uploader and sign in
                    </Link>
                </div>
            </div>
        </div>
    );
}
