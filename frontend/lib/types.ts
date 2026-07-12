export type RawCsvRow = Record<string, string>;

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
  crm_status?: string;
  crm_note?: string;
  data_source?: string;
  possession_time?: string;
  description?: string;
}

export interface ImportApiResponse {
  success: boolean;
  totalRows: number;
  totalImported: number;
  totalSkipped: number;
  imported: Array<{ rowIndex: number; record: CrmRecord }>;
  skipped: Array<{ rowIndex: number; reason: string; originalRow: RawCsvRow }>;
  batches: { total: number; failed: number };
  error?: string;
}

export const CRM_FIELD_ORDER: (keyof CrmRecord)[] = [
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

export type Step = "upload" | "preview" | "processing" | "result";
