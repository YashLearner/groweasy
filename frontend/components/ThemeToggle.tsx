"use client";

import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const stored = window.matchMedia("(prefers-color-scheme: dark)").matches;
    setIsDark(stored);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  return (
    <button
      onClick={() => setIsDark((d) => !d)}
      aria-label="Toggle dark mode"
      className="rounded-lg border border-line px-3 py-1.5 text-sm text-muted transition-colors hover:text-ink dark:border-lineDark dark:hover:text-inkDark"
    >
      {isDark ? "Light mode" : "Dark mode"}
    </button>
  );
}
