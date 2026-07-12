import Papa from "papaparse";
import { RawCsvRow } from "./types";

export interface ParsedCsv {
  rows: RawCsvRow[];
  fields: string[];
}

/** Parses a File into rows for the preview table. No AI involved here. */
export function parseCsvClient(file: File): Promise<ParsedCsv> {
  return new Promise((resolve, reject) => {
    Papa.parse<RawCsvRow>(file, {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (h) => h.trim(),
      complete: (result) => {
        const rows = (result.data || []).filter((row) =>
          Object.values(row).some((v) => (v ?? "").toString().trim() !== "")
        );
        if (rows.length === 0) {
          reject(new Error("The CSV file has no data rows to preview."));
          return;
        }
        resolve({ rows, fields: result.meta.fields ?? [] });
      },
      error: (err) => reject(err),
    });
  });
}
