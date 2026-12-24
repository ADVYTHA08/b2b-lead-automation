
# B2B Lead Enrichment & Automated Verification Funnel

A Google Sheets and Google Apps Script automation project developed as part of the 3SVK Ecosystem Platform internship.

## Project Overview

This project automates B2B lead cleaning, validation, duplicate detection, revenue-fit scoring, lead classification, and certificate verification.

It uses synthetic demonstration data and keeps lead qualification, partner referral tracking, and certificate verification as separate processes.

## Features

### 1. Data Hygiene

- Trims unnecessary whitespace.
- Standardizes company and contact names.
- Converts email addresses to lowercase.
- Validates email formats.
- Extracts and normalizes company domains.
- Flags free email domains that cannot verify company identity.

### 2. Duplicate Detection

- Checks normalized email addresses against `Leads_Master`.
- Checks company and domain combinations.
- Detects duplicate records within the uploaded batch.
- Routes duplicate and incomplete records to `Review_Needed`.

### 3. Revenue-Fit Scoring

Calculates a score from 0–100 using:

- Organization type.
- Team size.
- Automation readiness.

Leads are classified into:

- `Workshop_Sponsor`
- `Workflow_Audit`
- `Partner_Referral`
- `Needs_Review`

The scoring logic normalizes organization types to lowercase to ensure consistent scoring regardless of input capitalization.

### 4. Verification Funnel

- Creates verification records for accepted leads.
- Tracks partner referral touchpoints independently.
- Retains certificate-only records even when a lead is under review.
- Retrieves certificate statuses from a GitHub-hosted JSON file.

### 5. Resilience and Execution Controls

- Retry mechanism with exponential backoff.
- Script locking through `LockService`.
- Daily execution limit.
- Integration configuration through `PropertiesService`.
- Execution logs and error handling.

## Google Sheets Structure

| Sheet | Purpose |
|---|---|
| Raw_Sample_Leads | Synthetic input records |
| Leads_Master | Existing lead records |
| Clean_Leads | Valid, nonduplicate leads |
| Review_Needed | Invalid, incomplete, and duplicate records |
| Verification_Funnel | Lead and certificate tracking |
| Run_Logs | Pipeline execution history |
| Outreach_Pitch_Template | Outreach planning template |

## Certificate Verification

Certificate records are maintained separately in `certificates.json`.

Demo certificate IDs:

- `DEMO-CERT-001`
- `DEMO-CERT-002`
- `DEMO-CERT-003`

The pipeline retrieves certificate records from the configured GitHub raw JSON URL.

Certificate verification is independent of lead acceptance and partner referral status.

## Testing Results

Latest successful pipeline execution:

| Metric | Result |
|---|---:|
| Records processed | 15 |
| Accepted leads | 12 |
| Review records | 3 |
| Duplicate records | 2 |
| Verification funnel records | 13 |
| Certificates checked | 1 |

Additional tests performed:

- Spreadsheet connection test.
- Certificate verification test.
- Certificate edge-case test.
- Lead classification test.
- Retry mechanism test.
- Integration configuration test.
- Daily execution limit check.
- Revenue-fit scoring test (5/5 organization types passed).
- Repeated pipeline execution.

## Quota and Error Handling

- Uses a daily execution limit of 50 pipeline runs.
- Uses `LockService` to prevent overlapping pipeline executions.
- Uses exponential backoff for certificate-source requests and configured webhook requests.
- Stores integration settings in Apps Script Script Properties.
- Logs successful and failed pipeline executions.

The daily-limit guard was tested below the configured limit. Concurrent execution locking is implemented but has not been stress-tested.

## Current Integration Scope

- GitHub-hosted certificate JSON lookup is implemented and tested.
- Webhook sending is available through a configurable function, but successful live delivery has not been demonstrated.
- External company enrichment requires a separately configured provider and API integration; it is not currently active.

## Repository Contents

- `workflow.gs` — Google Apps Script implementation.
- `certificates.json` — Synthetic certificate records.
- `TESTING.md` — Test procedures and results.

## Data Privacy

Only synthetic demonstration data is used. No real customer or personal lead information is included.

## Project Status

Core lead-processing and certificate-verification pipeline implemented and tested using synthetic data. The project includes data cleaning, duplicate detection, revenue-fit scoring, lead classification, certificate verification, and execution safeguards.
## Demo Google Sheet

[View B2B Lead Automation - Week1](https://docs.google.com/spreadsheets/d/1Kx1jSFrdhYiIeDSacqk8hRhFpENTYnZqPxK30IGvAtQ/edit?usp=sharing)
