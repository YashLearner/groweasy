"use client";

import { useState } from "react";
import { CRM_FIELD_ORDER, ImportApiResponse } from "@/lib/types";

interface ResultsTableProps {
  result: ImportApiResponse;
  onStartOver: () => void;
}

export function ResultsTable({ result, onStartOver }: ResultsTableProps) {
  const [tab, setTab] = useState<"imported" | "skipped">("imported");

  return (
    <div className="w-full">
      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <SummaryCard label="Total rows" value={result.totalRows} tone="neutral" />
        <SummaryCard
          label="Imported"
          value={result.totalImported}
          tone="success"
        />
        <SummaryCard label="Skipped" value={result.totalSkipped} tone="warning" />
        <SummaryCard
          label="AI batches"
          value={`${result.batches.total - result.batches.failed}/${result.batches.total}`}
          tone={result.batches.failed > 0 ? "danger" : "neutral"}
        />
      </div>

      <div className="mb-4 flex items-center justify-between">
        <div className="inline-flex rounded-lg border border-line p-1 dark:border-lineDark">
          <TabButton
            active={tab === "imported"}
            onClick={() => setTab("imported")}
          >
            Imported ({result.totalImported})
          </TabButton>
          <TabButton
            active={tab === "skipped"}
            onClick={() => setTab("skipped")}
          >
            Skipped ({result.totalSkipped})
          </TabButton>
        </div>
        <button
          onClick={onStartOver}
          className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-canvas dark:border-lineDark dark:text-inkDark dark:hover:bg-canvasDark"
        >
          Import another file
        </button>
      </div>

      {tab === "imported" ? (
        <div className="overflow-hidden rounded-xl border border-line dark:border-lineDark">
          <div className="data-scroll max-h-[480px] overflow-auto">
            <table className="w-full min-w-max border-collapse text-left text-sm">
              <thead className="sticky-thead">
                <tr className="bg-canvas dark:bg-canvasDark">
                  <th className="whitespace-nowrap border-b border-line px-4 py-3 font-display text-xs font-medium uppercase tracking-wide text-muted dark:border-lineDark">
                    #
                  </th>
                  {CRM_FIELD_ORDER.map((field) => (
                    <th
                      key={field}
                      className="whitespace-nowrap border-b border-line px-4 py-3 font-display text-xs font-medium uppercase tracking-wide text-muted dark:border-lineDark"
                    >
                      {field}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.imported.map((item) => (
                  <tr
                    key={item.rowIndex}
                    className="border-b border-line last:border-0 hover:bg-canvas/60 dark:border-lineDark dark:hover:bg-canvasDark/60"
                  >
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-muted">
                      {item.rowIndex + 1}
                    </td>
                    {CRM_FIELD_ORDER.map((field) => (
                      <td
                        key={field}
                        className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-ink dark:text-inkDark"
                      >
                        {field === "crm_status" && item.record[field] ? (
                          <StatusPill value={item.record[field]!} />
                        ) : (
                          item.record[field] || (
                            <span className="text-muted/50">—</span>
                          )
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line dark:border-lineDark">
          <div className="data-scroll max-h-[480px] overflow-auto">
            <table className="w-full min-w-max border-collapse text-left text-sm">
              <thead className="sticky-thead">
                <tr className="bg-canvas dark:bg-canvasDark">
                  <th className="whitespace-nowrap border-b border-line px-4 py-3 font-display text-xs font-medium uppercase tracking-wide text-muted dark:border-lineDark">
                    #
                  </th>
                  <th className="whitespace-nowrap border-b border-line px-4 py-3 font-display text-xs font-medium uppercase tracking-wide text-muted dark:border-lineDark">
                    Reason
                  </th>
                  <th className="whitespace-nowrap border-b border-line px-4 py-3 font-display text-xs font-medium uppercase tracking-wide text-muted dark:border-lineDark">
                    Original row (raw)
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.skipped.map((item) => (
                  <tr
                    key={item.rowIndex}
                    className="border-b border-line last:border-0 hover:bg-canvas/60 dark:border-lineDark dark:hover:bg-canvasDark/60"
                  >
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-muted">
                      {item.rowIndex + 1}
                    </td>
                    <td className="max-w-xs px-4 py-2.5 text-xs text-warning">
                      {item.reason}
                    </td>
                    <td className="max-w-lg truncate px-4 py-2.5 font-mono text-xs text-muted">
                      {JSON.stringify(item.originalRow)}
                    </td>
                  </tr>
                ))}
                {result.skipped.length === 0 && (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-4 py-8 text-center text-sm text-muted"
                    >
                      Nothing was skipped — every row had usable contact info.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number | string;
  tone: "neutral" | "success" | "warning" | "danger";
}) {
  const toneClasses: Record<string, string> = {
    neutral: "text-ink dark:text-inkDark",
    success: "text-success",
    warning: "text-warning",
    danger: "text-danger",
  };
  return (
    <div className="rounded-xl border border-line bg-surface px-4 py-3 dark:border-lineDark dark:bg-surfaceDark">
      <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
      <p className={`font-display text-2xl font-semibold ${toneClasses[tone]}`}>
        {value}
      </p>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
        active
          ? "bg-accent text-white"
          : "text-muted hover:text-ink dark:hover:text-inkDark"
      }`}
    >
      {children}
    </button>
  );
}

function StatusPill({ value }: { value: string }) {
  const toneMap: Record<string, string> = {
    GOOD_LEAD_FOLLOW_UP: "bg-success-soft text-success",
    DID_NOT_CONNECT: "bg-warning-soft text-warning",
    BAD_LEAD: "bg-danger-soft text-danger",
    SALE_DONE: "bg-accent-soft text-accent-dark",
  };
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide ${
        toneMap[value] || "bg-canvas text-muted"
      }`}
    >
      {value}
    </span>
  );
}
