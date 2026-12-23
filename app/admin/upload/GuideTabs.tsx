"use client";

import { useEffect, useState } from "react";

/** The guide's menu: plain tabs with an underline on the section being read. */
export default function GuideTabs({ sections }: { sections: readonly (readonly [string, string])[] }) {
    const [active, setActive] = useState(sections[0][0]);

    useEffect(() => {
        const update = () => {
            const line = window.innerHeight * 0.35;
            let current = sections[0][0];
            for (const [id] of sections) {
                const el = document.getElementById(id);
                if (el && el.getBoundingClientRect().top <= line) current = id;
            }
            setActive(current);
        };
        update();
        window.addEventListener("scroll", update, { passive: true });
        window.addEventListener("resize", update);
        return () => {
            window.removeEventListener("scroll", update);
            window.removeEventListener("resize", update);
        };
    }, [sections]);

    return (
        <nav aria-label="Guide sections" className="z-20 border-b border-slate-200 bg-white sm:sticky sm:top-16">
            <div className="mx-auto grid max-w-6xl grid-cols-2 px-5 sm:grid-cols-4 sm:px-8">
                {sections.map(([id, label]) => (
                    <a
                        key={id}
                        href={`#${id}`}
                        onClick={() => setActive(id)}
                        aria-current={active === id ? "true" : undefined}
                        className={`border-b-[3px] px-1 py-2.5 text-center text-[15px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-utar-blue sm:py-3.5 sm:text-base ${
                            active === id ? "border-utar-red text-utar-navy" : "border-transparent text-slate-500 hover:border-slate-300 hover:text-utar-navy"
                        }`}
                    >
                        {label}
                    </a>
                ))}
            </div>
        </nav>
    );
}
