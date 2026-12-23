# B2B Lead Enrichment & Automated Verification Funnel

A Google Sheets and Google Apps Script automation system designed to clean, validate, deduplicate, score, and route B2B leads through an automated verification workflow.

This project was developed as part of the **3SVK Ecosystem Platform – AI Automation & Workflow Engineering Internship, Week 1**.

## 1. Project Overview

The system automates the initial stages of B2B lead management by processing raw lead records and organizing them into structured categories.

It reduces manual data-cleaning work, identifies duplicate and incomplete records, calculates revenue-fit scores, and maintains a separate verification funnel.

The project uses synthetic demonstration data and does not require real customer information.

## 2. Objectives

- Clean and standardize incoming B2B lead information.
- Validate email addresses and business domains.
- Identify duplicate leads using normalized email and company-domain matching.
- Calculate revenue-fit scores for lead qualification.
- Route qualified and incomplete records into separate sheets.
- Maintain verification and partner-referral touchpoints.
- Verify public certificate records independently of lead contact information.
- Implement execution limits, retry handling, and script locking.

## 3. Technology Stack

| Technology | Purpose |
|---|---|
| Google Sheets | Lead database and reporting |
| Google Apps Script | Workflow automation |
| JavaScript | Data processing and business logic |
| GitHub | Source-code version control |
| JSON | Public certificate record storage |
| PropertiesService | Script configuration and execution counters |
| LockService | Execution locking |
| UrlFetchApp | External certificate record retrieval |

## 4. System Architecture

The workflow follows this general process:

```text
Raw Sample Leads
       |
       v
Data Cleaning and Validation
       |
       v
Duplicate Detection
       |
       v
Revenue-Fit Scoring
       |
       v
Lead Classification
       |
       +--------------------+
       |                    |
       v                    v
  Clean Leads          Review Needed
       |
       v
Verification Funnel
       |
       +---------------------------+
       |                           |
       v                           v
Certificate Verification    Partner Referral Tracking
       |
       v
Run Logs and Execution Monitoring
```

## 5. Google Sheets Structure

The spreadsheet contains seven worksheets.

| Worksheet | Description |
|---|---|
| Raw_Sample_Leads | Contains 15 synthetic B2B lead records |
| Leads_Master | Stores existing records for duplicate comparison |
| Clean_Leads | Stores accepted and processed leads |
| Verification_Funnel | Tracks lead verification and referral statuses |
| Review_Needed | Stores invalid, incomplete, or duplicate records |
| Run_Logs | Records pipeline execution information |
| Outreach_Pitch_Template | Provides a structured outreach and pitch template |

### Verification_Funnel Fields

The verification funnel contains:

- Company_Name
- Lead_Category
- Verification_Status
- Touchpoint
- Last_Updated
- Certificate_ID
- Certificate_Status
- Partner_Referral_Status

Certificate verification and partner-referral tracking are maintained independently.

## 6. Implemented Features

### A. Data Cleaning and Standardization

- Removes unnecessary whitespace.
- Standardizes company and contact names.
- Converts email addresses to lowercase.
- Validates email syntax.
- Extracts business domains.
- Identifies common free-email providers.

### B. Duplicate Detection

- Matches normalized email addresses against Leads_Master.
- Checks company and business-domain combinations.
- Identifies duplicates within the current batch.
- Routes conflicting records to Review_Needed.

### C. Revenue-Fit Scoring

Each lead receives a score from 0 to 100 based on:

| Factor | Maximum Score |
|---|---:|
| Organization type | 40 |
| Team size | 30 |
| Automation readiness | 30 |
| **Total** | **100** |

Lead categories include:

- Workshop_Sponsor
- Workflow_Audit
- Partner_Referral
- Needs_Review

### D. Verification Funnel

- Creates verification records for accepted leads.
- Tracks verification status and touchpoints.
- Separately tracks partner-referral status.
- Avoids exposing personal contact information in the verification funnel.

### E. Public Certificate Verification

A separate `certificates.json` file stores synthetic public certificate records in GitHub.

The Apps Script implementation:

- Retrieves certificate records from GitHub.
- Parses the JSON response.
- Matches certificate IDs.
- Returns VALID, REVOKED, NOT_FOUND, or INVALID_REQUEST statuses.
- Uses retry handling for temporary lookup failures.
- Does not transmit lead contact information during certificate lookup.

### F. Resilience and Execution Safety

- Uses LockService to protect pipeline execution.
- Implements a configurable daily execution limit.
- Uses exponential backoff for retryable external operations.
- Uses PropertiesService for script configuration and execution counters.
- Includes error handling and execution logging.
- Keeps API keys and webhook configuration out of the source code.

## 7. Repository Structure

```text
b2b-lead-automation/
│
├── README.md
├── workflow.gs
├── TESTING.md
└── certificates.json
```

### File Descriptions

- `workflow.gs` – Main Google Apps Script implementation.
- `README.md` – Project overview and setup documentation.
- `TESTING.md` – Testing scenarios, results, and limitations.
- `certificates.json` – Separate synthetic public certificate records.

## 8. Setup and Execution

### Prerequisites

- A Google account.
- A Google Spreadsheet.
- Access to Google Apps Script.
- A GitHub account.

### Setup Instructions

1. Create a Google Spreadsheet.
2. Create the required seven worksheets.
3. Add synthetic lead records to Raw_Sample_Leads.
4. Add existing comparison records to Leads_Master.
5. Open **Extensions → Apps Script**.
6. Add the contents of `workflow.gs`.
7. Save the project.
8. Run `testConnection()` to check spreadsheet connectivity.
9. Run `runTestPipeline()` to execute the main workflow.
10. Run `testCertificateVerification()` to test public certificate lookup.
11. Run `syncVerificationStatuses()` to update certificate and referral statuses.

Authorize the required Google permissions when prompted.

## 9. Testing and Results

The workflow was tested using 15 synthetic B2B lead records.

### Main Pipeline Execution

| Metric | Result |
|---|---:|
| Total records processed | 15 |
| Accepted leads | 13 |
| Review records | 2 |
| Verification funnel records | 13 |
| Execution status | SUCCESS |
| Execution duration | Approximately 1.823 seconds |

### Additional Tests

The project includes tests for:

- Spreadsheet connectivity.
- Data cleaning and validation.
- Duplicate detection.
- Revenue-fit scoring.
- Certificate verification.
- Certificate edge cases.
- Daily execution-limit simulation.
- Exponential backoff retry behaviour.
- Script execution locking.

Detailed test documentation is available in `TESTING.md`.

## 10. Privacy and Data Handling

- Uses synthetic demonstration lead records.
- Does not require real customer contact information.
- Keeps certificate records separate from lead records.
- Does not include contact names or email addresses in the certificate verification request.
- Stores integration configuration using Script Properties.
- Does not publish API keys or credentials in the repository.

## 11. Current Limitations

- Email validation checks syntax and domain format; it does not confirm mailbox existence.
- Certificate verification checks records in the public demonstration JSON file; it does not independently validate certificates with an issuing institution.
- Company enrichment through external commercial APIs is not currently integrated.
- Webhook delivery is not currently implemented.
- Leads_Master is used for duplicate comparison and is not automatically updated with accepted records.
- Retry handling is implemented for external certificate retrieval; it is not a general retry system for every spreadsheet operation.
- The daily execution-limit test is a simulation; the production counter is maintained separately through Script Properties.

## 12. Future Improvements

- Integrate reliable company-enrichment APIs.
- Add configurable webhook notifications.
- Improve company-domain and organization validation.
- Introduce scheduled verification updates.
- Add automated reporting and dashboard visualizations.
- Extend integration and failure-recovery testing.

## 13. Conclusion

This project demonstrates an end-to-end B2B lead processing workflow using Google Sheets and Google Apps Script. It combines data cleaning, validation, duplicate detection, revenue-fit scoring, lead routing, public certificate verification, and execution-safety mechanisms.

The modular design provides a foundation for extending the system with external enrichment services, webhook integrations, and more advanced business automation workflows.

---

**Project:** B2B Lead Enrichment & Automated Verification Funnel  
**Platform:** 3SVK Ecosystem Platform  
**Internship Track:** AI Automation & Workflow Engineering  
**Week:** 1

