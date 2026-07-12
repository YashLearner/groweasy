import { chunk } from "../services/csvParser";
import { extractBatch } from "../services/aiExtractor";
import { ExtractionResult, RawCsvRow } from "../types";

const BATCH_SIZE = Number(process.env.BATCH_SIZE || 25);
// Cap concurrent in-flight batches to stay within API rate limits.
const CONCURRENCY = 3;

/**
 * Splits all rows into batches and runs AI extraction across them with
 * limited concurrency, collecting results (and batch failure count) as it
 * goes.
 */
export async function runExtractionPipeline(rows: RawCsvRow[]): Promise<{
  results: ExtractionResult[];
  totalBatches: number;
  failedBatches: number;
}> {
  const batches = chunk(rows, BATCH_SIZE);
  const allResults: ExtractionResult[][] = new Array(batches.length);
  let failedBatches = 0;

  let cursor = 0;
  async function worker() {
    while (cursor < batches.length) {
      const myIndex = cursor++;
      const batchRows = batches[myIndex];
      const batchStartIndex = myIndex * BATCH_SIZE;
      const { results, failed } = await extractBatch(batchRows, batchStartIndex);
      allResults[myIndex] = results;
      if (failed) failedBatches++;
    }
  }

  const workers = Array.from({ length: Math.min(CONCURRENCY, batches.length) }, () =>
    worker()
  );
  await Promise.all(workers);

  return {
    results: allResults.flat(),
    totalBatches: batches.length,
    failedBatches,
  };
}
