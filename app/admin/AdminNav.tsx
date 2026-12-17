"use client";

import { usePathname } from "next/navigation";
import { BarChart3, FolderOpen, MessageSquareText, Pin, Users } from "lucide-react";

/** The admin's menu: usage dashboard, department accounts, all departments' documents, pinned answers, student feedback. */
export default function AdminNav() {
    const path = usePathname() ?? "";
    const items = [
        { href: "/admin/analytics", label: "Usage dashboard", icon: BarChart3 },
        { href: "/admin/accounts", label: "Department accounts", icon: Users },
        { href: "/admin/upload", label: "All departments' documents", icon: FolderOpen },
        { href: "/admin/pinned", label: "Pinned answers", icon: Pin },
        { href: "/admin/feedback", label: "Feedback", icon: MessageSquareText },
    ];
    return (
        <div className="border-b border-utar-blue bg-utar-navy text-sm text-zinc-300">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-1 px-4 py-1.5">
                <span className="mr-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">UTARCHAT admin</span>
                {items.map(({ href, label, icon: Icon }) => {
                    const on = path.startsWith(href);
                    return (
                        <a key={href} href={href} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 ${on ? "bg-white/15 font-semibold text-white" : "hover:bg-white/10 hover:text-white"}`}>
                            <Icon className="h-4 w-4" /> {label}
                        </a>
                    );
                })}
            </div>
        </div>
    );
}
