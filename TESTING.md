# Testing Documentation

## 1. Test Environment

- Platform: Google Sheets
- Automation: Google Apps Script
- Test runner: `runTestPipeline()`
- Sample dataset: 15 synthetic B2B lead records

## 2. Test Cases

| Test Case | Expected Result | Status |
|---|---|---|
| Valid lead records | Accepted into Clean_Leads | Passed |
| Invalid email | Routed to Review_Needed | Passed |
| Duplicate email | Routed to Review_Needed | Passed |
| Existing company and domain | Duplicate detected | Passed |
| Revenue-fit scoring | Score calculated from defined factors | Passed |
| Verification funnel | Created without contact names or email addresses | Passed |
| Pipeline execution | Completed successfully | Passed |

## 3. Latest Pipeline Execution

| Metric | Result |
|---|---:|
| Records processed | 15 |
| Accepted leads | 13 |
| Review records | 2 |
| Verification funnel records | 13 |
| Execution duration | 1.823 seconds |
| Execution status | SUCCESS |

## 4. Resilience and Safety

- LockService prevents overlapping pipeline executions.
- Daily execution limit is configured to 50 runs.
- Exponential backoff retry helper is available for future external API or webhook operations.
- API keys and webhook URLs are read from Script Properties.
- Placeholder credentials are treated as unconfigured.
- Verification funnel excludes contact names and email addresses.

## 5. Known Limitations

- Email validation checks syntax and domain format, not mailbox existence.
- No external email verification API or webhook is connected.
- Leads_Master is used for duplicate checking and is not automatically updated.
- The retry helper is not currently connected to an external service.

## 6. Conclusion

The sample pipeline successfully processed 15 synthetic B2B lead records, accepted 13 records, and routed 2 records for review. The verification funnel was generated successfully, and the latest execution completed without errors.
