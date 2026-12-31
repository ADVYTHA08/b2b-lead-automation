# B2B Lead Enrichment & Automated Verification Funnel

A Google Sheets and Google Apps Script automation project developed as part of the 3SVK Ecosystem Platform internship.

## Project Overview

This project automates B2B lead cleaning, validation, duplicate detection, revenue-fit scoring, lead classification, certificate verification, and outreach management.

It uses synthetic demonstration data and keeps lead qualification, partner referral tracking, certificate verification, and outreach operations as separate processes.

The project was developed in two stages:

- **Week 1:** B2B Lead Enrichment & Automated Verification Funnel.
- **Week 2:** Automated Outreach Dispatch, Webhook Ingestion & SLA Escalation Engine.

---

# Week 1 – B2B Lead Enrichment & Automated Verification Funnel

## 1. Features

### 1.1 Data Hygiene

- Trims unnecessary whitespace.
- Standardizes company and contact names.
- Converts email addresses to lowercase.
- Validates email formats.
- Extracts and normalizes company domains.
- Flags free email domains that cannot verify company identity.

### 1.2 Duplicate Detection

- Checks normalized email addresses against `Leads_Master`.
- Checks company and domain combinations.
- Detects duplicate records within the uploaded batch.
- Routes duplicate and incomplete records to `Review_Needed`.

### 1.3 Revenue-Fit Scoring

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

### 1.4 Verification Funnel

- Creates verification records for accepted leads.
- Tracks partner referral touchpoints independently.
- Retains certificate-only records even when a lead is under review.
- Retrieves certificate statuses from a GitHub-hosted JSON file.

### 1.5 Resilience and Execution Controls

- Script locking through `LockService`.
- Daily execution limit.
- Integration configuration through `PropertiesService`.
- Execution logs and error handling.
- Retry handling for configured external requests, where implemented.

## 2. Google Sheets Structure

| Sheet | Purpose |
|---|---|
| `Raw_Sample_Leads` | Synthetic input records |
| `Leads_Master` | Existing lead records |
| `Clean_Leads` | Valid, nonduplicate leads |
| `Review_Needed` | Invalid, incomplete, and duplicate records |
| `Verification_Funnel` | Lead and certificate tracking |
| `Run_Logs` | Pipeline execution history |
| `Outreach_Pitch_Template` | Reusable outreach planning templates |

## 3. Certificate Verification

Certificate records are maintained separately in `certificates.json`.

Demo certificate IDs:

- `DEMO-CERT-001`
- `DEMO-CERT-002`
- `DEMO-CERT-003`

The pipeline retrieves certificate records from the configured GitHub raw JSON URL.

Certificate verification is independent of lead acceptance and partner referral status.

## 4. Week 1 Testing Results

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

## 5. Quota and Error Handling

- Uses a daily execution limit of 50 pipeline runs.
- Uses `LockService` to reduce overlapping pipeline execution conflicts.
- Stores integration settings in Apps Script Script Properties.
- Logs successful and failed pipeline executions.

The daily-limit guard was tested below the configured limit. Concurrent execution locking is implemented but has not been stress-tested.

## 6. Current Integration Scope

- GitHub-hosted certificate JSON lookup is implemented and tested.
- Webhook sending is available through a configurable function, but successful live delivery has not been demonstrated.
- External company enrichment requires a separately configured provider and API integration; it is not currently active.

---

# Week 2 – Automated Outreach Dispatch, Webhook Ingestion & SLA Escalation Engine

**Task ID:** `TSK-FACFFF7F`  
**Category:** AI Automation & Workflow Engineering

## 1. Overview

Week 2 extends the Week 1 B2B Lead Automation Pipeline by introducing an automated outreach management system with queue-based dispatch, webhook event processing, and Service Level Agreement (SLA) monitoring.

The system identifies eligible leads, prepares personalized outreach messages using existing templates, tracks outreach status, processes incoming partner events, and flags leads that do not receive a qualifying response within 48 hours.

## 2. Objectives

- Automate outreach preparation for qualified leads.
- Prevent duplicate queue entries using unique Lead IDs.
- Support safe email testing through a configurable `DRY_RUN` mode.
- Receive and validate webhook events.
- Track partner replies, meeting bookings, and email bounces.
- Detect 48-hour SLA breaches and create escalation records.
- Maintain execution logs for monitoring and debugging.

## 3. Architecture and Workflow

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
                   /           \
              DRY_RUN         Live Mode
                 |                |
          Log Simulation      Send Email
                   \           /
                         |
                         v
              Outreach Status Tracking
                         |
              +----------+----------+
              |                     |
              v                     v
       Webhook Ingestion       SLA Monitoring
              |                     |
       Token Validation        48-Hour Check
              |                     |
       Event Processing         Escalations
              |                     |
              +----------+----------+
                         |
                         v
                     Run Logs
```

## 4. Main Components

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

## 5. Lead Eligibility and State Tracking

A lead is eligible for outreach when:

- Revenue Fit Score is greater than or equal to 70.
- Lead ID is available.
- Company name and email are available.
- Outreach status is `NEW`.
- The lead has not already been added to the outreach queue.

The outreach lifecycle is tracked using the following states:

```text
NEW → QUEUED → DISPATCHED → REPLIED
```

A lead that does not receive a qualifying response within 48 hours can transition to:

```text
DISPATCHED → ESCALATED
```

Webhook events such as `partner_reply` and `meeting_booked` update the lead response status to `REPLIED`.

Bounce events are recorded separately using the `BOUNCED` response status.

## 6. Google Sheets Structure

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

## 7. Webhook Integration

The `doPost(e)` function accepts JSON webhook requests.

Supported event types:

- `partner_reply`
- `meeting_booked`
- `bounce`

The endpoint validates a shared secret token stored in Google Apps Script Properties before processing an event.

It also checks event IDs to prevent processing the same event more than once.

### Sample Webhook JSON

```json
{
  "token": "YOUR_WEBHOOK_TOKEN",
  "event_id": "EVENT-001",
  "lead_id": "LEAD-001",
  "event_type": "partner_reply"
}
```

Replace `YOUR_WEBHOOK_TOKEN` with the value stored in the Apps Script property `WEBHOOK_TOKEN`.

**Never publish the actual webhook token in this repository.**

### Sample cURL Request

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

**Deployment status:** Webhook processing has been tested internally using synthetic events. External HTTP delivery has not yet been independently verified.

## 8. SLA Escalation

The SLA monitoring function checks leads that have been dispatched but have not received a qualifying response within 48 hours.

When a breach is detected:

1. The lead is identified.
2. An escalation record is created.
3. The outreach status is updated to `ESCALATED`.
4. An escalation digest is prepared or sent, depending on the configured execution mode.
5. The execution is recorded in the run logs.

An hourly time-driven trigger is configured for automated monitoring.

The SLA simulation was tested using temporary synthetic data, and the original lead data was restored after testing.

## 9. Safety and Reliability

The implementation includes:

- `LockService` to reduce concurrent execution conflicts.
- `try/catch/finally` error handling.
- Webhook token validation.
- Duplicate webhook event checks.
- Duplicate outreach queue prevention.
- MailApp quota checks before live email sending.
- Execution metrics and error logging.
- A configurable dry-run mode.

### Dry-Run Configuration

```text
DRY_RUN = true
```

When dry-run mode is enabled, outreach dispatch is simulated and no real emails are sent.

The simulation is recorded in the queue using:

```text
DRY_RUN_SIMULATED
```

The current Week 2 implementation does not yet include exponential-backoff retries. Email sending is not blindly retried because an uncertain send result could lead to duplicate emails.

## 10. Testing and Results

The implementation was tested using synthetic lead and webhook data.

### Lead Processing Results

| Metric | Result |
|---|---:|
| Total leads | 12 |
| Eligible leads (score >= 70) | 9 |
| Ineligible leads | 3 |
| Leads queued | 9 |
| Dry-run dispatch processed | 9 |
| Dispatch failures | 0 |
| Real emails sent | 0 |

### Functional Tests Performed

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

The dispatch tests were performed with `DRY_RUN = true`. The nine eligible leads were marked as simulated dispatches, and no real emails were sent.

Webhook and SLA functionality were validated using internal synthetic test functions. External webhook delivery and duplicate-event rejection through an HTTP request have not yet been independently verified.

## 11. Limitations and Future Improvements

- Deploy the webhook as a Google Apps Script Web App and perform an external HTTP integration test.
- Test duplicate webhook event rejection through an external request.
- Implement exponential-backoff retries for safe retryable operations.
- Add monitoring and notification improvements for production usage.
- Perform controlled live-email testing only after explicit configuration and authorization.
- Add additional integration providers for external company enrichment.

## 12. Conclusion

Week 2 extends the original B2B lead automation workflow with outreach queue management, dry-run dispatch, webhook-based event processing, and SLA escalation monitoring.

The implementation successfully processed nine eligible leads in dry-run mode, simulated partner reply handling, and validated SLA breach detection.

It also maintains execution records and protects against duplicate queue entries and webhook events through its tracking and validation mechanisms.

---

# Repository Contents

- `workflow.gs` — Week 1 lead enrichment and verification implementation.
- `outreach_webhook_engine.gs` — Week 2 outreach dispatch, webhook ingestion, and SLA escalation implementation.
- `certificates.json` — Synthetic certificate records.
- `TESTING.md` — Test procedures, execution results, and validation notes.
- `README.md` — Project overview, architecture, configuration, and usage documentation.

# Data Privacy

Only synthetic demonstration data is used. No real customer or personal lead information is included.

# Project Status

The project implements the core lead-processing and certificate-verification pipeline from Week 1 and the outreach queue management, dry-run dispatch, webhook event processing, and SLA escalation components from Week 2.

Core functionality has been tested using synthetic data.

External webhook deployment and HTTP testing, as well as exponential-backoff retries for Week 2, remain future improvements.

## Demo Google Sheet

[View B2B Lead Automation - Week 1](https://docs.google.com/spreadsheets/d/1Kx1jSFrdhYiIeDSacqk8hRhFpENTYnZqPxK30IGvAtQ/edit?usp=sharing)

## Source Code

- [Week 1 – workflow.gs](https://github.com/ADVYTHA08/b2b-lead-automation/blob/main/workflow.gs)
- [Week 2 – outreach_webhook_engine.gs](https://github.com/ADVYTHA08/b2b-lead-automation/blob/main/outreach_webhook_engine.gs)
- [GitHub Repository](https://github.com/ADVYTHA08/b2b-lead-automation)
