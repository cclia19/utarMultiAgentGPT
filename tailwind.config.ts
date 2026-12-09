import type { Config } from "tailwindcss";

const config: Config = {
    // Follows the device / browser light or dark setting.
    darkMode: "media",
    content: [
        "./pages/**/*.{js,ts,jsx,tsx,mdx}",
        "./components/**/*.{js,ts,jsx,tsx,mdx}",
        "./app/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            fontFamily: {
                sans: ["var(--font-inter)"],
            },
            // UTAR / UTARCHAT logo colours (staff pages: uploader, guide, admin).
            colors: {
                utar: {
                    navy: "#1B1A47",
                    blue: "#1B428F",
                    red: "#E30B17",
                    sky: "#A9D9EE",
                    mist: "#EEF3FB",
                },
            },
        },
    },
    plugins: [],
};
export default config;
