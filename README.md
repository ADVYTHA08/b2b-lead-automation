# B2B Lead Enrichment & Automated Verification Funnel

## 1. Project Overview

This project implements an automated B2B lead processing workflow using Google Sheets and Google Apps Script.

The system cleans incoming lead data, validates email addresses, identifies duplicate records, calculates revenue-fit scores, categorizes leads, and creates internal verification records.

## 2. Technology Stack

- Google Sheets
- Google Apps Script
- JavaScript
- PropertiesService
- LockService

## 3. Spreadsheet Structure

| Sheet | Purpose |
|---|---|
| Raw_Sample_Leads | Stores incoming sample leads |
| Leads_Master | Existing records for duplicate checking |
| Clean_Leads | Stores validated and scored leads |
| Review_Needed | Stores duplicate and incomplete records |
| Verification_Funnel | Tracks internal verification |
| Run_Logs | Stores execution information |
| Outreach_Pitch_Template | Stores outreach planning examples |
| Testing_Summary | Records test cases and results |

## 4. Main Features

### Data Cleaning
- Removes unnecessary whitespace.
- Standardizes company and contact names.
- Converts emails to lowercase.
- Checks basic email format.
- Extracts website domains.
- Identifies common free-email providers.

### Duplicate Detection
- Checks normalized email addresses.
- Checks company and domain combinations.
- Routes duplicate records to the review sheet.

### Revenue-Fit Scoring
Calculates a score out of 100 based on:
- Organization type (40 points maximum).
- Team size (30 points maximum).
- Automation readiness (30 points maximum).

### Lead Categorization
Assigns one of the following categories:
- Workshop_Sponsor
- Workflow_Audit
- Partner_Referral
- Needs_Review

### Verification Funnel
- Creates internal verification records.
- Tracks status and touchpoints.
- Excludes contact names and email addresses.
- Remains separate from public certificate records.

### Reliability
- Prevents simultaneous executions using LockService.
- Enforces a daily execution limit.
- Includes an exponential retry helper.
- Stores integration configuration using PropertiesService.
- Logs execution results.

## 5. Testing Results

The pipeline was tested using 15 synthetic B2B records.

Latest recorded execution:
- Total processed: 15
- Accepted: 13
- Sent for review: 2
- Execution duration: approximately 2.784 seconds
- Execution status: SUCCESS

## 6. Privacy and Compliance

- Uses synthetic sample data.
- Avoids gated scraping.
- Keeps personal contact information out of the verification funnel.
- Does not expose API credentials in source code.
- Separates partner verification from public certificate records.

## 7. How to Run

1. Open the associated Google Sheet.
2. Select Extensions → Apps Script.
3. Open workflow.gs.
4. Select runTestPipeline().
5. Click Run.
6. Inspect the output sheets and Run_Logs.

## 8. Limitations and Future Improvements

- Email validation checks syntax, not actual mailbox existence.
- External enrichment APIs and webhooks are not connected.
- The retry helper is available for future external integrations.
- The current pipeline does not automatically append accepted records to Leads_Master.
- Stronger domain validation and expanded automated testing can be added.

## 9. Conclusion

This project demonstrates an automated B2B lead-processing workflow with data cleaning, duplicate detection, revenue-fit scoring, verification tracking, and execution monitoring using Google Sheets and Google Apps Script.
