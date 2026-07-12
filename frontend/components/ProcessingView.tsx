"use client";

import { useEffect, useState } from "react";

const STAGES = [
  "Uploading CSV to the server",
  "Parsing rows and detecting columns",
  "Batching rows for AI extraction",
  "Mapping fields to GrowEasy CRM schema",
  "Validating statuses and sources",
];

export function ProcessingView({ rowCount }: { rowCount: number }) {
  const [stageIndex, setStageIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setStageIndex((i) => (i < STAGES.length - 1 ? i + 1 : i));
    }, 1400);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-line bg-surface px-6 py-16 text-center dark:border-lineDark dark:bg-surfaceDark">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-full border-2 border-accent-soft">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
      <p className="font-display text-lg font-medium text-ink dark:text-inkDark">
        Extracting CRM fields with AI
      </p>
      <p className="mt-1 text-sm text-muted">
        Processing {rowCount} row{rowCount === 1 ? "" : "s"} — this can take a
        moment for larger files
      </p>

      <ul className="mt-8 w-full max-w-sm space-y-2 text-left">
        {STAGES.map((stage, i) => (
          <li
            key={stage}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
              i === stageIndex
                ? "bg-accent-soft text-accent-dark"
                : i < stageIndex
                ? "text-muted"
                : "text-muted/40"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 flex-shrink-0 rounded-full ${
                i <= stageIndex ? "bg-accent" : "bg-line dark:bg-lineDark"
              }`}
            />
            {stage}
          </li>
        ))}
      </ul>
    </div>
  );
}
