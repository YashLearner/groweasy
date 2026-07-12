import { ImportApiResponse } from "./types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000";

export async function importCsv(file: File): Promise<ImportApiResponse> {
  const formData = new FormData();
  formData.append("csv", file);

  const res = await fetch(`${API_BASE_URL}/api/import`, {
    method: "POST",
    body: formData,
  });

  let json: ImportApiResponse;
  try {
    json = await res.json();
  } catch {
    throw new Error(
      `Server returned an unexpected response (status ${res.status}).`
    );
  }

  if (!res.ok || !json.success) {
    throw new Error(json.error || `Import failed with status ${res.status}.`);
  }

  return json;
}
