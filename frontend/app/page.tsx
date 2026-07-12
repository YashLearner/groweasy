"use client";

import { useCallback, useState } from "react";
import { FileUpload } from "@/components/FileUpload";
import { CsvPreviewTable } from "@/components/CsvPreviewTable";
import { ProcessingView } from "@/components/ProcessingView";
import { ResultsTable } from "@/components/ResultsTable";
import { Stepper } from "@/components/Stepper";
import { ThemeToggle } from "@/components/ThemeToggle";
import { parseCsvClient } from "@/lib/parseCsvClient";
import { importCsv } from "@/lib/api";
import { ImportApiResponse, RawCsvRow, Step } from "@/lib/types";

export default function HomePage() {
  const [step, setStep] = useState<Step>("upload");
  const [file, setFile] = useState<File | null>(null);
  const [rows, setRows] = useState<RawCsvRow[]>([]);
  const [fields, setFields] = useState<string[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportApiResponse | null>(null);

  const handleFileSelected = useCallback(async (selected: File) => {
    setUploadError(null);
    if (!selected.name.toLowerCase().endsWith(".csv")) {
      setUploadError("Please upload a .csv file.");
      return;
    }
    try {
      const { rows, fields } = await parseCsvClient(selected);
      setFile(selected);
      setRows(rows);
      setFields(fields);
      setStep("preview");
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Could not parse this CSV file."
      );
    }
  }, []);

  const handleConfirm = useCallback(async () => {
    if (!file) return;
    setImportError(null);
    setStep("processing");
    try {
      const response = await importCsv(file);
      setResult(response);
      setStep("result");
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : "Import failed unexpectedly."
      );
      setStep("preview");
    }
  }, [file]);

  const handleStartOver = useCallback(() => {
    setStep("upload");
    setFile(null);
    setRows([]);
    setFields([]);
    setResult(null);
    setImportError(null);
    setUploadError(null);
  }, []);

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-10 flex items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-accent">
            GrowEasy
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-ink dark:text-inkDark">
            CSV Lead Importer
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted">
            Upload a CSV from any source — Facebook Lead Ads, Google Ads,
            Excel, another CRM, or a hand-built sheet — and AI will map it
            into GrowEasy's CRM format automatically.
          </p>
        </div>
        <ThemeToggle />
      </header>

      <div className="mb-8">
        <Stepper current={step} />
      </div>

      {step === "upload" && (
        <FileUpload onFileSelected={handleFileSelected} errorMessage={uploadError} />
      )}

      {step === "preview" && (
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-display text-lg font-medium text-ink dark:text-inkDark">
                {file?.name}
              </p>
              <p className="text-sm text-muted">
                {rows.length} row{rows.length === 1 ? "" : "s"} detected across{" "}
                {fields.length} column{fields.length === 1 ? "" : "s"}. Nothing
                has been sent for AI processing yet.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleStartOver}
                className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-canvas dark:border-lineDark dark:text-inkDark dark:hover:bg-canvasDark"
              >
                Choose a different file
              </button>
              <button
                onClick={handleConfirm}
                className="rounded-lg bg-accent px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-dark"
              >
                Confirm &amp; import
              </button>
            </div>
          </div>
          {importError && (
            <p className="mb-4 rounded-lg bg-danger-soft px-4 py-2 text-sm text-danger">
              {importError}
            </p>
          )}
          <CsvPreviewTable fields={fields} rows={rows} />
        </div>
      )}

      {step === "processing" && <ProcessingView rowCount={rows.length} />}

      {step === "result" && result && (
        <ResultsTable result={result} onStartOver={handleStartOver} />
      )}
    </main>
  );
}
