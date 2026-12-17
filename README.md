# 🐾 PawSure — Pet Insurance Claims Processing System

## Overview

The **PawSure Pet Insurance Claims Processing System** is a full-stack Proof of Concept (POC) application designed to streamline the end-to-end pet insurance claim lifecycle. It supports policy eligibility verification, a guided multi-step claim submission wizard, interactive analytics, claim review & payout calculation, reporting, and Excel/CSV import and export.

---

## Objectives

- Verify pet insurance policy eligibility before claim submission.
- Guide policyholders through a multi-step claim submission wizard with live payout previews.
- Review, approve, partially approve, or reject submitted claims with full audit history.
- Visualize claim statuses and monthly claimed vs. approved trends on the dashboard.
- Filter historical claims, generate reports, and export to Excel, CSV, or Print/PDF.
- Bulk-import claims from Excel (`.xlsx`) workbooks with business-rule validation.

---

# Technology Stack

## Frontend

- **Angular 22** (Standalone Components, Reactive Forms, Router, HttpClient)
- **TypeScript**, **HTML5**, **CSS3** (Custom CSS variables with **Light & Dark Mode**, Print styles)
- **SVG Analytics Charts** (Status Donut Chart & Monthly Claimed vs. Approved Bar Chart)
- **Vitest** (Frontend unit tests)

## Backend

- **ASP.NET Core Web API (.NET 10)**
- **Entity Framework Core**
- **ClosedXML** (`.xlsx` import/export)
- **OpenAPI / Swagger UI**
- **NUnit**, **FluentAssertions**, **Moq** (Backend unit & repository tests)

## Database

- **PostgreSQL (Supabase)** via `Npgsql.EntityFrameworkCore.PostgreSQL`
- **SQLite** (in-memory database for repository unit tests)

---

# Application Modules

## 1. Navigation Shell & Theme

- Sticky **PawSure** top navigation bar with active links for:
  - `Dashboard`
  - `Submit Claim`
  - `History & Reports`
  - `Import & Export`
- Persistent **☀ Light / 🌙 Dark** theme toggle saved in `localStorage`.

---

## 2. Dashboard (`/dashboard`)

The dashboard provides real-time operational visibility and quick claim inspection.

### Features

- **KPI Summary Cards:** Total Claims (with approval rate), Submitted, Under Review, Approved (+ partial count), and Rejected.
- **Financial Overview:** Total Claimed Value and Total Approved Payout with a live payout-ratio progress bar.
- **Analytics Charts:**
  - **Claims by Status** interactive SVG donut chart.
  - **Monthly Claimed vs. Approved** comparison bar chart.
- **Claims Table & Filtering:** Live search across claim number, policy number, pet name, clinic, or diagnosis, plus status filter chips.
- **Quick View Modal:** Opens any claim in an overlay displaying the 3-stage claim timeline, policy & pet info, treatment & payout summary, decision history, and a **Print Claim** button.

---

## 3. Submit New Claim (`/submit-claim`)

A **4-step guided wizard** paired with a sticky **Live Claim Preview** sidebar.

### Workflow

1. **Step 1 — Policy Check:** Enter a policy number and verify eligibility and coverage details (privately looks up only the entered policy).
2. **Step 2 — Treatment Info:** Enter treatment details, clinic, diagnosis, claimed amount, invoice number, and optional supporting document name.
3. **Step 3 — Review & Confirm:** Inspect a complete summary of policy, pet, treatment, and estimated payout before submitting.
4. **Step 4 — Submitted:** Displays confirmation, generated claim number (`CLM-...`), and a 3-stage status timeline.

### Live Claim Preview

Updates in real time as the user fills out the form:

- Policy Number & Pet Name
- Treatment Date, Clinic, Diagnosis, Invoice #
- Claim Amount − Deductible = **Estimated Eligible Amount**
- **Estimated Max Payout** (based on reimbursement % and capped by the policy's annual limit)

### Validations & Business Rules

- Policy must exist and have `Active` status.
- Treatment date must fall within the policy start and end dates.
- Claimed amount must be greater than zero and exceed the policy deductible.
- Duplicate invoice numbers for the same policy are rejected (`409 Conflict`).
- **Annual Limit Notice:** If claimed amount or calculated reimbursement exceeds the policy annual limit, a clear non-blocking notice explains that payout will be capped at the remaining annual limit.
- Treatment dates are normalized to UTC for PostgreSQL `timestamptz` compatibility.

---

## 4. Claim Review (`/claims/:claimNumber`)

Allows claims reviewers to inspect and process claims through the workflow.

### Features

- **3-Stage Claim Timeline:** `Claim Submitted` → `Under Review` → `Final Decision`.
- **Policy & Coverage Card:** Displays policy period, coverage type, reimbursement %, annual limit, and a **Remaining Annual Benefit** progress bar.
- **Automated Reimbursement Breakdown:**
  - `Claimed Amount − Deductible = Eligible Amount`
  - `Calculated Reimbursement = Eligible Amount × Reimbursement %`
  - Capped at `Remaining Annual Limit` when applicable (with an explanatory notice if capped).
- **Available Review Actions:**
  - **Start Review:** Moves a `Submitted` claim to `Under Review`.
  - **Approve:** Approves up to the maximum allowed reimbursable amount with review notes.
  - **Partially Approve:** Approves a custom amount below the maximum allowed with a reason.
  - **Reject:** Rejects the claim with a required rejection reason.
- **Decision History Timeline:** Chronological audit trail of every workflow decision.
- **Print / PDF:** Dedicated print stylesheet for exporting claim summaries.

---

## 5. Claim History & Reports (`/reports`)

Provides historical search, analytics, and multi-format report exports.

### Search & Filters

- Claim Number
- Status (`Submitted`, `Under Review`, `Approved`, `Partially Approved`, `Rejected`)
- Treatment Date Range (`From` / `To`)
- Amount Range (`Minimum` / `Maximum`)
- Policy Number
- Clinic

### Reports & Exports

- **Status Summary Strip:** Counts for `Submitted`, `Under Review`, `Approved`, `Partial`, `Rejected`, and **Average Claimed Amount**.
- **Claim History Table:** Filterable table with clickable claim IDs and status pills.
- **Monthly Claims Breakdown:** Visual progress bars and summary table showing monthly claim counts, total claimed, total approved, and average claim amount.
- **Highest-Value Claims:** Ranked Top 5 claims by claimed amount (stacked below the monthly breakdown).
- **Export Options:** **Export CSV**, **Export PDF / Print**, and **Export Excel (`.xlsx`)**.

---

## 6. Import & Export Claims (`/import-export`)

Supports bulk claim ingestion and full workbook export using `.xlsx` files.

### Import Claims

- Drag-and-drop / click file picker accepting `.xlsx` workbooks with a `Claims` sheet.
- Required columns (in order):
  `PolicyNumber`, `TreatmentDate`, `Clinic`, `Diagnosis`, `TreatmentDescription`, `ClaimedAmount`, `InvoiceNumber`, `DocumentName`
- Validates policy status, policy period, deductible threshold, and duplicate invoices (both within the file and in the database).

### Export Claims

- Generates `PetClaims.xlsx` containing four worksheets:
  - `Policies`
  - `Claims`
  - `ClaimDecisions`
  - `ClaimDocuments`

---

# Claims Workflow

```text
Pet Owner submits claim
         │
         ▼
     Submitted
         │
         ▼
    Under Review
         │
         ├──► Approved
         ├──► Partially Approved
         └──► Rejected
```

---

# Running Locally

### Backend (`PetClaims.Api`)

```powershell
dotnet run --project backend/PetClaims.Api
```

- API runs on `http://localhost:5287` (Swagger UI available in Development at `/swagger`).
- Run backend tests:

```powershell
dotnet test tests/PetClaims.Tests/PetClaims.Tests.csproj
```

### Frontend (`pet-claims-ui`)

```powershell
cd frontend/pet-claims-ui
npm install
npm start
```

- App runs on `http://localhost:4200`.
- Build & run frontend tests:

```powershell
npm run build
npm test -- --watch=false
```
