# GrowEasy AI CSV Importer

An AI-powered CSV importer that ingests **any** CSV layout (Facebook Lead Ads
exports, Google Ads exports, Excel sheets, other CRM exports, manual
spreadsheets) and maps it into GrowEasy's CRM lead schema using Claude.

```
groweasy-csv-importer/
├── backend/     # Node.js + Express + TypeScript API (AI extraction)
├── frontend/    # Next.js 14 (App Router) + TypeScript + Tailwind UI
├── samples/     # Example CSVs in different formats for testing
└── docker-compose.yml
```

## How it works

1. **Upload** — user drags/drops or picks a `.csv` file. Nothing is sent to
   the server yet.
2. **Preview** — the file is parsed entirely in the browser (PapaParse) and
   shown in a scrollable, sticky-header table so the user can sanity-check it
   before committing.
3. **Confirm** — only on clicking "Confirm & import" is the raw file
   `POST`ed to the backend at `/api/import`.
4. **Backend pipeline**:
   - Parses the CSV generically (no assumptions about column names).
   - Splits rows into batches (default 25 rows/batch, 3 batches processed
     concurrently).
   - Sends each batch to Claude with a detailed system prompt encoding every
     business rule in the assignment (allowed `crm_status`/`data_source`
     enums, multi-email/phone handling, skip conditions, date format, etc).
   - Retries a batch up to 3 times (exponential backoff) on transient errors
     or malformed JSON; if it still fails, that batch's rows are safely
     marked "skipped" (never silently dropped).
   - Returns structured JSON: imported records, skipped records + reasons,
     and totals.
5. **Result** — frontend shows imported vs skipped records in tabs, with
   summary counts and batch success/failure counts.

## Why this approach

The hard part of this assignment isn't CSV parsing — it's reliably mapping
*arbitrary* column names to a fixed CRM schema. Instead of writing brittle
regex/heuristic column-matching, the mapping logic lives entirely in a single,
explicit, rule-heavy system prompt (`backend/src/services/aiExtractor.ts`)
that:
- Enumerates the exact CRM schema and what each field means.
- Gives the model concrete synonym examples per field (e.g. "Phone", "Mobile
  No", "Contact Number" → `mobile_without_country_code`).
- Hard-constrains `crm_status` and `data_source` to their allowed enum
  values, with instructions to leave them blank rather than invent a value.
- Encodes the multi-email/multi-phone and skip-row rules exactly as
  specified.
- Forces a strict, order-preserving JSON array output so the array can be
  zipped back to original row indices deterministically.

## Prerequisites

- Node.js 20+
- An Anthropic API key ([console.anthropic.com](https://console.anthropic.com))

## Local setup

### 1. Backend

```bash
cd backend
cp .env.example .env
# edit .env and set ANTHROPIC_API_KEY=sk-ant-...
npm install
npm run dev
```

Backend runs at `http://localhost:4000`. Health check: `GET /api/health`.

### 2. Frontend

In a second terminal:

```bash
cd frontend
cp .env.local.example .env.local
# NEXT_PUBLIC_API_BASE_URL should point at the backend above
npm install
npm run dev
```

Frontend runs at `http://localhost:3000`.

### 3. Try it

Open `http://localhost:3000`, upload one of the files in `samples/`
(e.g. `samples/real_estate_crm_export.csv`), preview it, confirm, and watch
the AI-mapped results appear.

## Running with Docker

```bash
export ANTHROPIC_API_KEY=sk-ant-...
docker compose up --build
```

Frontend: `http://localhost:3000` · Backend: `http://localhost:4000`.

## Running tests (backend)

```bash
cd backend
npm test
```

## API reference

### `POST /api/import`

`multipart/form-data` with a single field `csv` (the file).

**Response 200**

```json
{
  "success": true,
  "totalRows": 4,
  "totalImported": 3,
  "totalSkipped": 1,
  "imported": [
    { "rowIndex": 0, "record": { "name": "John Doe", "email": "...", "crm_status": "GOOD_LEAD_FOLLOW_UP", "...": "..." } }
  ],
  "skipped": [
    { "rowIndex": 2, "reason": "No email or phone number present in row", "originalRow": { "...": "..." } }
  ],
  "batches": { "total": 1, "failed": 0 }
}
```

**Error responses** (400/413/422/500) return
`{ "success": false, "error": "..." }` with the same envelope shape.

## Deployment

### Backend → Render (or Railway)

1. Push this repo to GitHub.
2. Create a new **Web Service** on [Render](https://render.com), pointing at
   the `backend/` directory as the root.
3. Build command: `npm install && npm run build`. Start command:
   `npm start`.
4. Add environment variables: `ANTHROPIC_API_KEY`, `CLAUDE_MODEL`,
   `CORS_ORIGIN` (your deployed frontend URL), `BATCH_SIZE`,
   `MAX_BATCH_RETRIES`.
5. Deploy — note the public URL, e.g. `https://groweasy-backend.onrender.com`.

### Frontend → Vercel

1. Import the repo in [Vercel](https://vercel.com), set the project **root
   directory** to `frontend/`.
2. Add environment variable `NEXT_PUBLIC_API_BASE_URL` = your backend's
   public URL from the step above.
3. Deploy — Vercel auto-detects Next.js.
4. Once deployed, go back to the backend's `CORS_ORIGIN` env var and set it
   to the Vercel URL, then redeploy the backend.

## Design notes

- **Type safety**: strict TypeScript on both frontend and backend; shared
  field ordering and schema kept in one `types.ts` per app to avoid drift.
- **Error handling**: file-type/size validation via Multer, CSV parse-error
  surfacing, per-batch AI retry with fail-safe skip (never crashes the whole
  import over one bad batch), and user-facing error banners on the frontend.
- **Batch processing**: bounded concurrency (3 batches in flight) to balance
  throughput against API rate limits; batch size configurable via env var.
- **UI**: sticky-header, horizontally + vertically scrollable tables for both
  the raw preview and the AI results; dark mode; distinct loading state
  during AI processing so users understand the app hasn't frozen.

## Bonus items implemented

- Drag & drop upload
- Progress/stage indicators during AI processing
- Retry mechanism for failed AI batches (with fail-safe skip)
- Dark mode
- Unit tests (CSV parsing/chunking)
- Docker setup (`Dockerfile` per app + root `docker-compose.yml`)
- Sample CSVs of varying formats in `samples/`
