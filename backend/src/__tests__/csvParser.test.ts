import { describe, it, expect } from "vitest";
import { parseCsv, chunk } from "../services/csvParser";

describe("parseCsv", () => {
  it("parses headers and rows generically without assuming fixed columns", () => {
    const csv = "Full Name,Phone,Email\nJohn Doe,9876543210,john@example.com";
    const { rows, fields } = parseCsv(csv);
    expect(fields).toEqual(["Full Name", "Phone", "Email"]);
    expect(rows).toHaveLength(1);
    expect(rows[0]["Full Name"]).toBe("John Doe");
  });

  it("drops fully empty rows", () => {
    const csv = "Name,Email\nJohn,john@example.com\n,\n";
    const { rows } = parseCsv(csv);
    expect(rows).toHaveLength(1);
  });
});

describe("chunk", () => {
  it("splits arrays into fixed-size batches preserving order", () => {
    const items = [1, 2, 3, 4, 5];
    expect(chunk(items, 2)).toEqual([[1, 2], [3, 4], [5]]);
  });
});
