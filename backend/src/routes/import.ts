import { Router, Request, Response } from "express";
import { upload } from "../middleware/upload";
import { parseCsv } from "../services/csvParser";
import { runExtractionPipeline } from "../utils/batch";
import { ImportApiResponse } from "../types";

export const importRouter = Router();

const MAX_ROWS = 5000; // sanity guard for extremely large files

importRouter.post(
  "/",
  upload.single("csv"),
  async (req: Request, res: Response<ImportApiResponse>) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          totalRows: 0,
          totalImported: 0,
          totalSkipped: 0,
          imported: [],
          skipped: [],
          batches: { total: 0, failed: 0 },
          error: "No CSV file uploaded. Expected multipart field name 'csv'.",
        });
      }

      const csvText = req.file.buffer.toString("utf-8");
      const { rows, errors } = parseCsv(csvText);

      if (rows.length === 0) {
        return res.status(422).json({
          success: false,
          totalRows: 0,
          totalImported: 0,
          totalSkipped: 0,
          imported: [],
          skipped: [],
          batches: { total: 0, failed: 0 },
          error:
            errors.length > 0
              ? `CSV could not be parsed: ${errors[0].message}`
              : "CSV contained no data rows.",
        });
      }

      if (rows.length > MAX_ROWS) {
        return res.status(413).json({
          success: false,
          totalRows: rows.length,
          totalImported: 0,
          totalSkipped: 0,
          imported: [],
          skipped: [],
          batches: { total: 0, failed: 0 },
          error: `File has ${rows.length} rows, which exceeds the ${MAX_ROWS} row limit for a single import.`,
        });
      }

      const { results, totalBatches, failedBatches } =
        await runExtractionPipeline(rows);

      const imported = results
        .filter((r) => r.status === "imported")
        .sort((a, b) => a.rowIndex - b.rowIndex)
        .map((r) => ({ rowIndex: r.rowIndex, record: r.record! }));

      const skipped = results
        .filter((r) => r.status === "skipped")
        .sort((a, b) => a.rowIndex - b.rowIndex)
        .map((r) => ({
          rowIndex: r.rowIndex,
          reason: r.reason || "Skipped",
          originalRow: r.originalRow,
        }));

      return res.status(200).json({
        success: true,
        totalRows: rows.length,
        totalImported: imported.length,
        totalSkipped: skipped.length,
        imported,
        skipped,
        batches: { total: totalBatches, failed: failedBatches },
      });
    } catch (err) {
      console.error("Import route error:", err);
      return res.status(500).json({
        success: false,
        totalRows: 0,
        totalImported: 0,
        totalSkipped: 0,
        imported: [],
        skipped: [],
        batches: { total: 0, failed: 0 },
        error: err instanceof Error ? err.message : "Unexpected server error",
      });
    }
  }
);
