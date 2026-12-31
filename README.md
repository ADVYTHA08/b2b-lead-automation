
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
## Week 2 – Automated Outreach Dispatch, Webhook Ingestion & SLA Escalation Engine

**Task ID:** `TSK-FACFFF7F`  
**Category:** AI Automation & Workflow Engineering

### 1. Overview

Week 2 extends the Week 1 B2B Lead Automation Pipeline by introducing an automated outreach management system with queue-based dispatch, webhook event processing, and Service Level Agreement (SLA) monitoring.

The system identifies eligible leads, prepares personalized outreach messages using existing templates, tracks outreach status, processes incoming partner events, and flags leads that do not receive a response within 48 hours.

### 2. Objectives

- Automate outreach preparation for qualified leads.
- Prevent duplicate queue entries using unique Lead IDs.
- Support safe email testing through a configurable `DRY_RUN` mode.
- Receive and validate webhook events.
- Track partner replies, meeting bookings, and email bounces.
- Detect 48-hour SLA breaches and create escalation records.
- Maintain execution logs for monitoring and debugging.

### 3. Architecture and Workflow

```text
                 Clean_Leads
                      |
                      v
             Lead Eligibility Check
                Score >= 70
                      |
                      v
             Outreach Queue Creation
                      |
                      v
              Template Selection
                      |
                      v
              Outreach Dispatch
                /          \
           DRY_RUN       Live Mode
              |              |
         Log Simulation   Send Email
                \          /
                      |
                      v
             Outreach Status Tracking
                      |
          +-----------+-----------+
          |                       |
          v                       v
    Webhook Ingestion       SLA Monitoring
          |                       |
    Token Validation        48-Hour Check
          |                       |
    Event Processing         Escalations
          |                       |
          +-----------+-----------+
                      |
                      v
                 Run Logs
```

### 4. Main Components

| Component | Description |
|---|---|
| `w2Initialize()` | Initializes Week 2 sheets and configuration properties. |
| `runWeek2Pipeline()` | Starts the outreach queue preparation process. |
| `w2PrepareOutreachQueue()` | Selects eligible leads with a revenue-fit score of at least 70. |
| `dispatchOutreach()` | Processes queued outreach records using dry-run or live mode. |
| `doPost(e)` | Receives and validates incoming webhook events. |
| `checkSlaBreaches()` | Identifies dispatched leads without a response after 48 hours. |
| `w2SendEscalationDigest()` | Prepares or sends an escalation summary. |
| `w2InstallSlaTrigger()` | Installs an hourly SLA monitoring trigger. |

### 5. Lead Eligibility and State Tracking

A lead is eligible for outreach when:

- Revenue Fit Score is greater than or equal to 70.
- Lead ID is available.
- Company name and email are available.
- Outreach status is `NEW`.
- The lead has not already been added to the outreach queue.

The system tracks outreach using statuses such as:

`NEW → QUEUED → DISPATCHED → REPLIED`

Leads that exceed the 48-hour response SLA can be marked:

`DISPATCHED → ESCALATED`

The system also records response events such as meeting bookings and email bounces.

### 6. Google Sheets Structure

The Week 2 implementation uses the following sheets:

| Sheet | Purpose |
|---|---|
| `Clean_Leads` | Stores lead information and outreach tracking fields. |
| `Outreach_Pitch_Template` | Stores reusable outreach templates. |
| `Outreach_Queue` | Stores prepared outreach messages and dispatch results. |
| `Escalations` | Stores leads that breach the response SLA. |
| `Webhook_Events` | Stores processed webhook event records. |
| `Week2_Run_Logs` | Records execution metrics and operation results. |

Additional tracking columns in `Clean_Leads` include:

- `Lead_ID`
- `Outreach_Status`
- `Queued_At`
- `Dispatched_At`
- `Response_Status`
- `Last_Event_ID`

### 7. Webhook Integration

The `doPost(e)` function accepts JSON webhook requests.

Supported event types:

- `partner_reply`
- `meeting_booked`
- `bounce`

The endpoint validates a shared secret token stored in Google Apps Script Properties before processing an event.

It also checks event IDs to prevent processing the same event more than once.

**Sample webhook JSON:**

```json
{
  "token": "YOUR_WEBHOOK_TOKEN",
  "event_id": "EVENT-001",
  "lead_id": "LEAD-001",
  "event_type": "partner_reply"
}
```

Replace `YOUR_WEBHOOK_TOKEN` with the value stored in the Apps Script property `WEBHOOK_TOKEN`. Never publish the actual token in this repository.

**Sample cURL request:**

```bash
curl -X POST "YOUR_DEPLOYED_WEB_APP_URL" \
  -H "Content-Type: application/json" \
  -d '{
    "token": "YOUR_WEBHOOK_TOKEN",
    "event_id": "EVENT-001",
    "lead_id": "LEAD-001",
    "event_type": "partner_reply"
  }'
```

Replace the URL with the deployed Google Apps Script Web App URL.

### 8. SLA Escalation

The SLA monitoring function checks leads that have been dispatched but have not received a qualifying response within 48 hours.

When a breach is detected:

1. The lead is identified.
2. An escalation record is created.
3. The outreach status is updated to `ESCALATED`.
4. An escalation digest is prepared or sent, depending on the configured execution mode.
5. The execution is recorded in the run logs.

An hourly time-driven trigger is configured for automated monitoring.

### 9. Safety and Reliability

The implementation includes:

- `LockService` to reduce concurrent execution conflicts.
- `try/catch/finally` error handling.
- Webhook token validation.
- Duplicate webhook event checks.
- Duplicate outreach queue prevention.
- MailApp quota checks before live email sending.
- Execution metrics and error logging.
- A configurable dry-run mode.

**Dry-run configuration:**

```text
DRY_RUN = true
```

When dry-run mode is enabled, outreach dispatch is simulated and no real emails are sent. The simulation is recorded in the queue using `DRY_RUN_SIMULATED`.

The current implementation does not yet include exponential-backoff retries or a completed external webhook deployment test. Live email dispatch is not enabled for the reported tests.

### 10. Testing and Results

The implementation was tested using synthetic lead and webhook data.

**Lead processing results:**

| Metric | Result |
|---|---:|
| Total leads | 12 |
| Eligible leads (score >= 70) | 9 |
| Ineligible leads | 3 |
| Leads queued | 9 |
| Dry-run dispatch processed | 9 |
| Dispatch failures | 0 |
| Real emails sent | 0 |

**Functional tests performed:**

| Test | Result |
|---|---|
| Week 2 initialization | PASS |
| Configuration validation | PASS |
| Lead eligibility filtering | PASS |
| Outreach queue preparation | PASS |
| Dry-run dispatch | PASS |
| Partner reply webhook simulation | PASS |
| SLA breach simulation | PASS |
| Original test data restoration | PASS |
| Hourly SLA trigger configuration | PASS – trigger already existed |

The webhook and SLA tests used temporary synthetic test data. Original lead data was restored after testing.

### 11. Limitations and Future Improvements

- Deploy the webhook as a Google Apps Script Web App and perform an external HTTP integration test.
- Test duplicate webhook event rejection through an external request.
- Implement exponential-backoff retries for safe retryable operations.
- Add monitoring and notification improvements for production usage.
- Perform controlled live-email testing only after explicit configuration and authorization.

### 12. Conclusion

Week 2 extends the original B2B lead automation workflow with outreach queue management, dry-run dispatch, webhook-based event processing, and SLA escalation monitoring.

The implementation successfully processed nine eligible leads in dry-run mode, simulated partner reply handling, and validated SLA breach detection. It also maintains execution records and protects against duplicate queue entries and webhook events.

**Source Code:** [Week 2 – outreach_webhook_engine.gs](https://github.com/ADVYTHA08/b2b-lead-automation/blob/main/outreach_webhook_engine.gs)

**Repository:** [B2B Lead Automation](https://github.com/ADVYTHA08/b2b-lead-automation)
