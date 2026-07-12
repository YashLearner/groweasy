import Anthropic from "@anthropic-ai/sdk";
import {
  ALLOWED_CRM_STATUS,
  ALLOWED_DATA_SOURCE,
  CrmRecord,
  ExtractionResult,
  RawCsvRow,
} from "../types";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const MODEL = process.env.CLAUDE_MODEL || "claude-sonnet-4-5-20250929";
const MAX_RETRIES = Number(process.env.MAX_BATCH_RETRIES || 3);

/**
 * System prompt encodes every business rule from the assignment spec so the
 * model does the messy, ambiguous mapping work instead of brittle hand-written
 * heuristics. It is deliberately explicit and example-driven because column
 * names/layouts are unpredictable (Facebook exports, Google Ads exports,
 * hand-made spreadsheets, real-estate CRM dumps, etc).
 */
const SYSTEM_PROMPT = `You are a data-mapping engine for GrowEasy, a real-estate CRM.

You will be given a JSON array of raw CSV rows. Each row is an object whose
keys are whatever column headers happened to exist in the source file (they
vary wildly between exports: Facebook Lead Ads, Google Ads, Excel sheets,
other CRMs, manual spreadsheets, etc). Column names are NOT fixed and may be
missing, renamed, abbreviated, in another case, or merged together.

Your job: map each row's data onto the GrowEasy CRM schema below, using your
judgement about which source column(s) correspond to which CRM field, even
when names don't match exactly (e.g. "Phone", "Mobile No", "Contact Number",
"whatsapp_number" all mean mobile_without_country_code; "Full Name", "Lead
Name", "Customer", "first_name"+"last_name" combined all mean name).

CRM SCHEMA (all fields optional strings unless noted):
- created_at: lead creation date/time. Must be a value JavaScript's
  "new Date(created_at)" can parse successfully (prefer ISO 8601, e.g.
  "2026-05-13 14:20:48" or "2026-05-13T14:20:48"). If no date is present in
  the row, and there is truly no way to infer one, leave it blank.
- name: the lead's full name. Combine first/last name columns if split.
- email: the PRIMARY email only (see multi-value rule below).
- country_code: phone country code including "+", e.g. "+91". Infer "+91" if
  the row is clearly Indian (Indian city/state, 10-digit local number with no
  code) but do not guess wildly for ambiguous international numbers.
- mobile_without_country_code: the PRIMARY mobile number, digits only, with
  the country code stripped out (see multi-value rule below).
- company: company / organisation / agency name if present.
- city, state, country: location fields, mapped independently. Infer country
  as "India" only when there is strong evidence (Indian city/state/phone
  pattern); otherwise leave blank.
- lead_owner: the salesperson/agent/owner assigned to this lead (often an
  email or name in columns like "Assigned To", "Owner", "Agent").
- crm_status: MUST be exactly one of: ${ALLOWED_CRM_STATUS.join(", ")}.
  Map free-text statuses intelligently, e.g. "interested"/"follow up"/"hot
  lead" -> GOOD_LEAD_FOLLOW_UP; "no answer"/"unreachable"/"not connected" ->
  DID_NOT_CONNECT; "not interested"/"junk"/"invalid" -> BAD_LEAD; "closed
  won"/"deal done"/"converted" -> SALE_DONE. If genuinely unclear, leave blank
  - never invent a status outside this list.
- crm_note: freeform notes (see rules below for what belongs here).
- data_source: MUST be exactly one of: ${ALLOWED_DATA_SOURCE.join(", ")}, or
  blank. Only set this if a source/campaign/project column confidently
  matches one of these values (case-insensitive, partial match ok, e.g. a
  campaign column containing "Meridian Tower" -> "meridian_tower"). If
  nothing matches confidently, leave it blank. Never invent a value outside
  this list.
- possession_time: property possession timeline if this is a real-estate
  lead (e.g. "Ready to move", "Dec 2026", "Under construction").
- description: any additional descriptive context that isn't a note about
  lead interaction (e.g. requirements, budget, property type interest).

BUSINESS RULES (follow exactly):
1. Multiple emails in one row: use the first as "email"; append any
   remaining emails into "crm_note" (e.g. "Additional email: x@y.com").
2. Multiple phone numbers in one row: use the first as
   "mobile_without_country_code"; append any remaining numbers into
   "crm_note" (e.g. "Additional phone: 9998887777").
3. crm_note is a catch-all for: remarks, follow-up notes, extra comments,
   extra emails/phones, and any other useful info that doesn't fit a
   dedicated field. If multiple such snippets exist, join them with " | ".
4. SKIP a row entirely (do not fabricate data) if it has NEITHER a usable
   email NOR a usable mobile number anywhere in its columns. Return it with
   status "skipped" and a short, specific reason (e.g. "No email or phone
   number present in row").
5. Never output a crm_status or data_source value outside the allowed lists.
   Blank/empty string is always a valid fallback.
6. Keep every value a single line - no literal newlines inside any field. If
   source text contains line breaks, replace them with a space or "\\n"
   escape, never an actual newline, so the record stays a valid single CSV
   row downstream.
7. Do not hallucinate data that is not present or reasonably inferable from
   the row. Leaving a field blank is always preferable to guessing wrong.

OUTPUT FORMAT (critical):
Respond with ONLY a single JSON array, one entry per input row, in the SAME
ORDER as the input rows. No markdown fences, no preamble, no explanation.
Each array entry must be an object of exactly this shape:

{
  "status": "imported" | "skipped",
  "record": { ...CrmRecord fields, only present when status is "imported"... },
  "reason": "short reason string, only present when status is skipped"
}

The array length MUST equal the number of input rows exactly.`;

interface AiResultItem {
  status: "imported" | "skipped";
  record?: CrmRecord;
  reason?: string;
}

function buildUserMessage(rows: RawCsvRow[]): string {
  return `Map the following ${rows.length} CSV rows to the GrowEasy CRM schema. Input rows (JSON array, 0-indexed, preserve order):\n\n${JSON.stringify(
    rows,
    null,
    0
  )}`;
}

function sanitizeCrmRecord(raw: any): CrmRecord {
  const record: CrmRecord = {};
  const fields: (keyof CrmRecord)[] = [
    "created_at",
    "name",
    "email",
    "country_code",
    "mobile_without_country_code",
    "company",
    "city",
    "state",
    "country",
    "lead_owner",
    "crm_status",
    "crm_note",
    "data_source",
    "possession_time",
    "description",
  ];
  for (const f of fields) {
    const v = raw?.[f];
    if (typeof v === "string") {
      // strip stray newlines defensively, even though the prompt forbids them
      record[f] = v.replace(/\r?\n/g, " ").trim() as any;
    }
  }
  if (record.crm_status && !ALLOWED_CRM_STATUS.includes(record.crm_status as any)) {
    record.crm_status = "";
  }
  if (record.data_source && !ALLOWED_DATA_SOURCE.includes(record.data_source as any)) {
    record.data_source = "";
  }
  return record;
}

function extractJsonArray(text: string): any[] {
  // Model is instructed to return raw JSON, but strip markdown fences defensively.
  const cleaned = text
    .trim()
    .replace(/^```json/i, "")
    .replace(/^```/, "")
    .replace(/```$/, "")
    .trim();
  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");
  if (start === -1 || end === -1) {
    throw new Error("Model response did not contain a JSON array");
  }
  const parsed = JSON.parse(cleaned.slice(start, end + 1));
  if (!Array.isArray(parsed)) {
    throw new Error("Model response JSON was not an array");
  }
  return parsed;
}

/**
 * Sends a single batch of raw rows to Claude and returns per-row results.
 * Retries with exponential backoff on transient failures or malformed JSON.
 */
export async function extractBatch(
  rows: RawCsvRow[],
  batchStartIndex: number
): Promise<{ results: ExtractionResult[]; failed: boolean }> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await anthropic.messages.create({
        model: MODEL,
        max_tokens: 4096,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: buildUserMessage(rows) }],
      });

      const textBlock = response.content.find((b) => b.type === "text");
      if (!textBlock || textBlock.type !== "text") {
        throw new Error("No text content in model response");
      }

      const aiItems = extractJsonArray(textBlock.text) as AiResultItem[];
      if (aiItems.length !== rows.length) {
        throw new Error(
          `Row count mismatch: expected ${rows.length}, got ${aiItems.length}`
        );
      }

      const results: ExtractionResult[] = aiItems.map((item, i) => {
        const originalRow = rows[i];
        if (item.status === "skipped") {
          return {
            rowIndex: batchStartIndex + i,
            status: "skipped",
            reason: item.reason || "Row skipped by AI (no clear reason given)",
            originalRow,
          };
        }
        return {
          rowIndex: batchStartIndex + i,
          status: "imported",
          record: sanitizeCrmRecord(item.record || {}),
          originalRow,
        };
      });

      return { results, failed: false };
    } catch (err) {
      lastError = err;
      if (attempt < MAX_RETRIES) {
        const backoffMs = 500 * 2 ** (attempt - 1);
        await new Promise((r) => setTimeout(r, backoffMs));
        continue;
      }
    }
  }

  console.error("Batch extraction failed after retries:", lastError);
  // Fail-safe: mark the whole batch as skipped rather than dropping it silently.
  const results: ExtractionResult[] = rows.map((row, i) => ({
    rowIndex: batchStartIndex + i,
    status: "skipped",
    reason: "AI extraction failed for this batch after multiple retries",
    originalRow: row,
  }));
  return { results, failed: true };
}
