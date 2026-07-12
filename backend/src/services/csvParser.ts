import Papa from "papaparse";
import { RawCsvRow } from "../types";

/**
 * Parses raw CSV text into an array of row objects keyed by the CSV's own
 * headers. We intentionally do NOT assume any fixed header names here -
 * whatever columns the file has are passed straight through so the AI layer
 * can interpret them.
 */
export function parseCsv(csvText: string): {
  rows: RawCsvRow[];
  fields: string[];
  errors: Papa.ParseError[];
} {
  const result = Papa.parse<RawCsvRow>(csvText, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(),
    dynamicTyping: false,
  });

  const rows = (result.data || []).filter(
    (row) => Object.values(row).some((v) => (v ?? "").toString().trim() !== "")
  );

  return {
    rows,
    fields: result.meta.fields ?? [],
    errors: result.errors ?? [],
  };
}

/** Splits an array into fixed-size chunks, preserving original order. */
export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}
