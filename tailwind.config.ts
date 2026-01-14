import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "#0a0a0a",
        surface: "#171717",
        border: "#262626",
        "text-primary": "#fafafa",
        "text-secondary": "#a1a1aa",
        accent: "#3b82f6",
        "accent-hover": "#2563eb",
      },
    },
  },
  plugins: [typography],
};

export default config;
