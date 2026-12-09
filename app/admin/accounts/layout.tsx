import type { Metadata } from "next";

export const metadata: Metadata = { title: "UTARCHAT department accounts", robots: { index: false, follow: false } };

export default function AccountsLayout({ children }: { children: React.ReactNode }) {
    return children;
}
