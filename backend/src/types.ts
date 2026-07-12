/**
 * GrowEasy CRM record shape. All fields are optional strings because the AI
 * fills in only what it can confidently extract/derive from a given row.
 */
export interface CrmRecord {
  created_at?: string;
  name?: string;
  email?: string;
  country_code?: string;
  mobile_without_country_code?: string;
  company?: string;
  city?: string;
  state?: string;
  country?: string;
  lead_owner?: string;
  crm_status?: CrmStatus | "";
  crm_note?: string;
  data_source?: DataSource | "";
  possession_time?: string;
  description?: string;
}

export type CrmStatus =
  | "GOOD_LEAD_FOLLOW_UP"
  | "DID_NOT_CONNECT"
  | "BAD_LEAD"
  | "SALE_DONE";

export type DataSource =
  | "leads_on_demand"
  | "meridian_tower"
  | "eden_park"
  | "varah_swamy"
  | "sarjapur_plots";

export const ALLOWED_CRM_STATUS: CrmStatus[] = [
  "GOOD_LEAD_FOLLOW_UP",
  "DID_NOT_CONNECT",
  "BAD_LEAD",
  "SALE_DONE",
];

export const ALLOWED_DATA_SOURCE: DataSource[] = [
  "leads_on_demand",
  "meridian_tower",
  "eden_park",
  "varah_swamy",
  "sarjapur_plots",
];

/** A raw row as parsed from the uploaded CSV, keyed by original headers. */
export type RawCsvRow = Record<string, string>;

/** One AI-extracted outcome for a single input row. */
export interface ExtractionResult {
  rowIndex: number;
  status: "imported" | "skipped";
  record?: CrmRecord;
  reason?: string;
  originalRow: RawCsvRow;
}

export interface ImportApiResponse {
  success: boolean;
  totalRows: number;
  totalImported: number;
  totalSkipped: number;
  imported: Array<{ rowIndex: number; record: CrmRecord }>;
  skipped: Array<{ rowIndex: number; reason: string; originalRow: RawCsvRow }>;
  batches: {
    total: number;
    failed: number;
  };
  error?: string;
}
