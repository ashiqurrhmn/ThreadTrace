# ThreadTrace

**Follow the journey of a garment—from raw materials to a digital product passport.**

ThreadTrace is a garment supply-chain traceability and Digital Product Passport (DPP) application built for the CSE 444 Software Architecture and Design Patterns project. It connects suppliers, material lots, production events, certificates, environmental estimates, and public product passports in one workspace.

```text
Raw material → Fabric production → Cutting → Sewing → Finishing → Packing → Shipment
       ↑                                                                     ↓
  Certificates & evidence                                      QR product passport
```

The application is designed for a local, demonstrable workflow using Next.js, Express, and PostgreSQL. Its role switcher and seeded data are intended for demonstration; see [Demo and deployment considerations](#demo-and-deployment-considerations) before using it with real data.

## Contents

- [Features](#features)
- [Getting started](#getting-started)
- [Demo roles and sample data](#demo-roles-and-sample-data)
- [Using the application](#using-the-application)
- [Architecture](#architecture)
- [Design patterns](#design-patterns)
- [API reference](#api-reference)
- [Verification and benchmarks](#verification-and-benchmarks)
- [Demo and deployment considerations](#demo-and-deployment-considerations)

## Features

| Area | What you can do |
| --- | --- |
| **Parties and facilities** | Register suppliers, mills, factories, and production lines. |
| **Lots and events** | Create material lots, record processing events, split or merge lots, append corrections, and verify event hash chains. |
| **Traceability** | Trace a finished product backward to its sources or a raw-material lot forward to downstream lots and passports. |
| **Mass balance** | Check input and output weights against configurable process-loss limits; violations can be blocked or flagged. |
| **Certificates** | Upload evidence, monitor expiry, and review sustainability claims supported by available evidence. |
| **Footprints** | Calculate water, energy, and carbon estimates using mass or piece-count allocation. |
| **Product passports** | Publish versioned passports with QR codes, claims, origin information, and public views. |
| **Compliance** | Review claim, certificate, process-loss, lineage, and confidentiality reports. |
| **Imports** | Upload CSV or Excel reports and review accepted and rejected rows. |
| **Settings** | Configure process steps, loss limits, emission factors, certificate types, allocation, and passport fields. |

## Getting started

### Prerequisites

- Node.js 20 or later and npm
- PostgreSQL 16 or later, running locally or reachable through a connection URL
- A PostgreSQL database for ThreadTrace

The project has been developed on Windows with PostgreSQL 18. Docker, Redis, and MinIO are not required for the local setup.

### 1. Configure and start the backend

From the `threadtrace` project directory, open PowerShell:

```powershell
cd backend
Copy-Item .env.example .env
```

Edit `backend/.env` and set `DATABASE_URL` to your PostgreSQL database and `JWT_SECRET` to a local secret of at least 16 characters. Set `FRONTEND_URL` to the frontend's actual origin; for the default local setup use `http://localhost:3000`. Do not commit real credentials.

The backend also supports `PORT`, `NODE_ENV`, `CACHE_DIR`, and `UPLOAD_DIR`; see [`backend/.env.example`](backend/.env.example) for the available settings.

Install dependencies and apply the existing migrations:

```powershell
npm.cmd install
npx.cmd prisma migrate deploy
```

To populate an **empty or disposable demo database**, run the seed once:

```powershell
npm.cmd run db:seed
```

> **Seed warning:** `db:seed` deletes and recreates application records, including users, lots, events, evidence, and passports. Do not run it against data you need to keep.

Start the API:

```powershell
npm.cmd run dev
```

The default API address is `http://localhost:4000`.

### 2. Configure and start the frontend

Open a second PowerShell window from the `threadtrace` directory:

```powershell
cd frontend
npm.cmd install
```

For the default local API, the frontend falls back to `http://localhost:4000/api/v1`. To use another API, create `frontend/.env.local`:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
```

Start the app:

```powershell
npm.cmd run dev
```

Open [http://localhost:3000](http://localhost:3000). `npm.cmd` and `npx.cmd` are used above to work around PowerShell systems that block `npm.ps1`; on other platforms, use `npm` and `npx`.

### Local links

| Resource | Address |
| --- | --- |
| Workspace | [localhost:3000](http://localhost:3000) |
| Sample public passport | [DPP-2026-NW-001](http://localhost:3000/passport/DPP-2026-NW-001) |
| API health | [localhost:4000/api/v1/health](http://localhost:4000/api/v1/health) |
| Swagger / OpenAPI | [localhost:4000/api/docs](http://localhost:4000/api/docs) |

## Demo roles and sample data

Use the **View as** selector in the top bar to switch between the seeded demo personas. Public passport pages do not require a login.

| Persona | Intended demo view |
| --- | --- |
| **EU Auditor** | Inspect system records, audits, and configuration. |
| **Factory Admin** | Manage production records, evidence, imports, and passports. |
| **NordicWear** | Explore the NordicWear brand view. |
| **EuroStyle** | Explore the EuroStyle brand view. |
| **Public Consumer** | View public information and QR passports. |

The seed includes example lots and passports:

| Example | Use |
| --- | --- |
| `LOT-SHIP-NW-01` | Backward trace from a NordicWear shipment. |
| `LOT-RAW-ORG-01` | Forward trace from an upstream organic material lot. |
| `DPP-2026-NW-001` | Sample NordicWear public passport. |
| `DPP-2026-NW-002` | Example used to inspect claim capping. |
| `DPP-2026-ES-001` | Sample EuroStyle passport. |

Sample cutting and packing import files are in [`backend/data/samples`](backend/data/samples). Available demo data depends on the state of the database; use the seed only when it is safe to replace that data.

## Using the application

### Overview

The dashboard summarizes parties, lots, events, passports, active certificates, cached snapshots, and available expiry alerts. Select a card or workspace shortcut to open its module. The top bar reports API and database status. Use **Theme** in the sidebar to switch between light and dark workspace modes.

### Parties and facilities

Choose **Parties & facilities** to browse suppliers and factories. An auditor or factory admin can register a party by providing its code, type, location, and business details, then add production lines with a process type and capacity. Audience views filter selected confidential fields.

### Lots, events, and integrity

1. Open **Lots & events** and create or select a lot.
2. Record a processing step such as `CUT`, `SEW`, `PACK`, or `SHIP`, including the facility and input/output weights.
3. Use **Split** to create two child lots in the current UI, or **Merge** to combine two parents into a child lot.
4. Append a **CORRECTION** event when an adjustment is needed; existing event records are not edited through the normal workflow.
5. Run the lot's hash-chain verification to check its recorded history for integrity.

Process loss is assessed using the configured limit and `BLOCK` or `FLAG` mode. A hash-chain check helps detect changes to recorded history; it does not independently establish that the original data was accurate.

### Forward and backward trace

Open **Traceability**, choose a direction, enter a lot or style identifier, and run the trace:

- **Backward:** start with `LOT-SHIP-NW-01` to explore upstream sources.
- **Forward:** start with `LOT-RAW-ORG-01` to explore downstream products and affected passports.

The results display paths, lots, split/merge edges, and query time. Quick presets are available on the page.

### Certificates and claims

In **Certificates**, an auditor or factory admin can attach a certificate or test report by entering its type, issuer, scope, facility, validity dates, and certified percentage where applicable. The page supports opening uploaded files and managing expiry or renewal.

The expiry simulation changes the certificate's state and can affect related passport claims. Use it with demo records. Public passport claims are assembled using available lineage and evidence; cached public snapshots also apply expiry filtering when read.

### Passports and environmental footprint

Open **Product passports**, select a passport, and inspect its versions, claims, footprint, and QR code. **Open Public Page** opens the consumer-facing view. An auditor or factory admin can create a passport or publish a new version with a `MASS` or `PIECE_COUNT` allocation method.

The footprint is an estimate based on available process data and configured factors. Its usefulness depends on the quality and completeness of those inputs.

### Imports

Open **Imports**, download a sample if needed, select an import type and CSV or `.xlsx` file, and upload it. The result reports accepted and rejected rows with reasons. Accepted rows may create production events, so imports change database state.

### Compliance and configuration

**Compliance** displays checks for over-claimed content, expired certificates, excess process loss, orphan lots, confidentiality, and cached passport readiness. The demo also includes a cross-brand access check.

**Settings** lets an auditor or factory admin configure process rules, emission factors, certificate types, default allocation, and custom passport fields. Changes affect future operations or passport publication and are stored in the database.

## Architecture

```mermaid
flowchart LR
    User[Factory / Brand / Auditor] --> Web[Next.js workspace]
    Consumer[Consumer / QR scan] --> Web
    Web -->|REST + JWT| API[Express API]
    API --> Services[Domain services and patterns]
    Services --> DB[(PostgreSQL)]
    Services --> Cache[Memory LRU + disk passport cache]
    Services --> Storage[Local evidence file storage]
```

- **Frontend:** Next.js App Router, React, TypeScript, and Tailwind CSS.
- **Backend:** Express and TypeScript, with Zod validation, JWT authentication, structured logging, and Problem Details error responses.
- **Database:** PostgreSQL through Prisma and `pg`; recursive queries traverse indexed lot relationships.
- **Storage:** Local evidence files and passport snapshots are accessed through storage and cache ports.
- **Expiry:** A scheduled sweep and observers support certificate alerts and dependent passport updates when the long-running backend is active.

### Repository layout

```text
threadtrace/
├── backend/
│   ├── api/                  # Serverless entry point
│   ├── data/samples/         # Example CSV and Excel imports
│   ├── prisma/               # Schema and migrations
│   └── src/
│       ├── config/           # Environment and default configuration
│       ├── middleware/       # Authentication, access checks, request tracing
│       ├── patterns/         # Domain design patterns
│       ├── ports/            # Cache and file-storage interfaces
│       ├── routes/           # API endpoints
│       ├── scripts/          # Demo seed, verification, benchmark
│       └── services/         # Domain logic
└── frontend/
    ├── public/               # Static assets
    └── src/                  # Pages, shared components, and API client
```

## Design patterns

| Pattern | Application |
| --- | --- |
| **State** | Controls allowed lot lifecycle transitions. |
| **Composite** | Represents connected lots for lineage operations. |
| **Visitor** | Separates footprint and claim calculations from traversal. |
| **Strategy** | Selects mass or piece-count footprint allocation. |
| **Builder** | Assembles passport payloads. |
| **Proxy** | Projects data for different audiences and filters selected confidential fields. |
| **Adapter** | Handles CSV/Excel inputs and abstracts storage and caching. |
| **Observer** | Connects evidence-expiry events to alerts and passport updates. |

## API reference

The interactive API documentation is available at [localhost:4000/api/docs](http://localhost:4000/api/docs) when the backend is running. API routes use the `/api/v1` prefix.

| Route | Purpose |
| --- | --- |
| `GET /health` | Database and cache status. |
| `POST /auth/login`, `POST /auth/demo-switch` | Credential login and demo persona selection. |
| `GET /parties`, `POST /parties`, `POST /parties/lines` | Parties and production lines. |
| `GET /lots`, `POST /lots`, `POST /lots/:id/events` | Lot records and events. |
| `POST /lots/:id/split`, `POST /lots/merge` | Split and merge operations. |
| `GET /trace/backward/:identifier`, `GET /trace/forward/:identifier` | Lineage tracing. |
| `GET /evidences`, `POST /evidences` | Evidence and certificate management. |
| `GET /passports/:code`, `POST /passports/:code/versions` | Audience-scoped passport and publishing. |
| `GET /public/passports/:code` | Public passport JSON. |
| `POST /imports/upload` | CSV and Excel import. |
| `GET /audit/defects`, `GET /audit/confidentiality` | Audit reports. |
| `GET /config`, `PUT /config/*` | Configuration. |

Use Swagger for request schemas, authentication requirements, and the full route list.

## Verification and benchmarks

From `backend`:

```powershell
npm.cmd run typecheck
npm.cmd run verify
npm.cmd run benchmark:qa1
```

From `frontend`:

```powershell
npm.cmd run typecheck
npm.cmd run build
```

> **Use a disposable test database for state-changing checks.** The verification script imports sample rows and upserts a process configuration. The benchmark creates and drops objects in a `qa1_bench` schema and generates a large dataset. The seed replaces application data.

The project documentation previously recorded a local benchmark on 200,000 lots and 2,000,000 events: 26.82 ms backward and 0.74 ms forward. These are historical measurements from one environment, not a guarantee of current performance; run the benchmark in a suitable test database to measure your own setup.

## Demo and deployment considerations

- **Demo authentication:** The current demo-switch endpoint can issue seeded role tokens without a password. Restrict or remove this mechanism and review authorization before exposing the application to untrusted users or real business data.
- **Public cache fallback:** When PostgreSQL is unavailable, the backend can serve an already cached public passport snapshot. This requires a running backend and a matching available cache entry; it does not make all database-backed features available offline.
- **Files and serverless environments:** Evidence uploads and passport snapshots use local disk; on Vercel the configured path is temporary storage. Persistent, shared storage and an appropriate cache are needed if files must survive instance replacement or be shared across instances.
- **Expiry scheduling:** The recurring sweep is scheduled by the long-running backend bootstrap. A serverless deployment needs an external scheduling mechanism if recurring sweeps are required.
- **Compliance:** The app provides traceability and claim-checking workflows for demonstration. Its output and sustainability estimates do not by themselves certify legal or regulatory compliance.

## Author

**Ashiqur Rahman** · [Portfolio](https://ashiqur.me) · [LinkedIn](https://www.linkedin.com/in/ashiqur-rahman00/) · [GitHub](https://github.com/ashiqurrhmn)
