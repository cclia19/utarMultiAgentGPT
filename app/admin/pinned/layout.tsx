import type { Metadata } from "next";

export const metadata: Metadata = { title: "UTARCHAT pinned answers", robots: { index: false, follow: false } };

export default function PinnedLayout({ children }: { children: React.ReactNode }) {
    return children;
}
