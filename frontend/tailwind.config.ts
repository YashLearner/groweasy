import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#F5F6F9",
        surface: "#FFFFFF",
        ink: "#10131A",
        muted: "#5B6472",
        line: "#E3E6EB",
        accent: {
          DEFAULT: "#4F46E5",
          dark: "#3730A3",
          soft: "#EEF0FE",
        },
        success: { DEFAULT: "#059669", soft: "#E4F5EE" },
        warning: { DEFAULT: "#D97706", soft: "#FBEDD9" },
        danger: { DEFAULT: "#DC2626", soft: "#FBE7E7" },
        // dark mode surfaces
        canvasDark: "#0B0E14",
        surfaceDark: "#12151D",
        inkDark: "#E7E9EE",
        lineDark: "#242833",
      },
      fontFamily: {
        display: ["var(--font-space-grotesk)", "sans-serif"],
        body: ["var(--font-inter)", "sans-serif"],
        mono: ["var(--font-jetbrains)", "monospace"],
      },
      borderRadius: {
        xl: "0.875rem",
      },
    },
  },
  plugins: [],
};

export default config;
