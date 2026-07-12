"use client";

import { RawCsvRow } from "@/lib/types";

interface CsvPreviewTableProps {
  fields: string[];
  rows: RawCsvRow[];
  maxRows?: number;
}

export function CsvPreviewTable({
  fields,
  rows,
  maxRows = 50,
}: CsvPreviewTableProps) {
  const visibleRows = rows.slice(0, maxRows);

  return (
    <div className="overflow-hidden rounded-xl border border-line dark:border-lineDark">
      <div className="data-scroll max-h-[420px] overflow-auto">
        <table className="w-full min-w-max border-collapse text-left text-sm">
          <thead className="sticky-thead">
            <tr className="bg-canvas dark:bg-canvasDark">
              <th className="whitespace-nowrap border-b border-line px-4 py-3 font-display text-xs font-medium uppercase tracking-wide text-muted dark:border-lineDark">
                #
              </th>
              {fields.map((field) => (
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
            {visibleRows.map((row, i) => (
              <tr
                key={i}
                className="border-b border-line last:border-0 hover:bg-canvas/60 dark:border-lineDark dark:hover:bg-canvasDark/60"
              >
                <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-muted">
                  {i + 1}
                </td>
                {fields.map((field) => (
                  <td
                    key={field}
                    className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-ink dark:text-inkDark"
                  >
                    {row[field] || (
                      <span className="text-muted/50">—</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > maxRows && (
        <p className="border-t border-line bg-canvas px-4 py-2 text-xs text-muted dark:border-lineDark dark:bg-canvasDark">
          Showing first {maxRows} of {rows.length} rows. All rows will be
          processed on confirm.
        </p>
      )}
    </div>
  );
}
