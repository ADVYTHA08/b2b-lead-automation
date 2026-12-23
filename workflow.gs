
/************************************************************
 * B2B LEAD ENRICHMENT & AUTOMATED VERIFICATION FUNNEL
 * Project: Week 1 Internship Task
 *
 * Main workflow:
 * 1. Read raw leads.
 * 2. Clean and normalize the data.
 * 3. Validate required fields.
 * 4. Detect duplicates using Leads_Master and current batch.
 * 5. Calculate revenue-fit score and lead category.
 * 6. Route accepted and rejected records.
 * 7. Create a privacy-preserving verification funnel.
 * 8. Log execution details.
 *
 * Note:
 * Leads_Master is used as a reference sheet. Accepted leads
 * are not automatically appended to it in this demo version.
 ************************************************************/


/* ==========================================================
   1. CONFIGURATION
   ========================================================== */

const CONFIG = {
  RAW_SHEET: "Raw_Sample_Leads",
  CLEAN_SHEET: "Clean_Leads",
  REVIEW_SHEET: "Review_Needed",
  MASTER_SHEET: "Leads_Master",
  FUNNEL_SHEET: "Verification_Funnel",
  LOG_SHEET: "Run_Logs",
  DAILY_RUN_LIMIT: 50
};


/* ==========================================================
   2. BASIC CONNECTION AND DATA READING
   ========================================================== */

function testConnection() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  Logger.log("Project connected successfully!");
  Logger.log("Spreadsheet: " + ss.getName());

  ss.getSheets().forEach(function(sheet) {
    Logger.log("Sheet found: " + sheet.getName());
  });
}


function getRequiredSheet(sheetName) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);

  if (!sheet) {
    throw new Error("Required sheet not found: " + sheetName);
  }

  return sheet;
}


function readLeadRecords() {
  const sheet = getRequiredSheet(CONFIG.RAW_SHEET);
  const data = sheet.getDataRange().getValues();

  Logger.log("Total rows including header: " + data.length);

  for (let i = 1; i < data.length; i++) {
    Logger.log(
      "Company: " + data[i][0] +
      " | Contact: " + data[i][1] +
      " | Email: " + data[i][2]
    );
  }
}


/* ==========================================================
   3. DATA CLEANING AND NORMALIZATION
   ========================================================== */

function cleanText(value) {
  if (value === null || value === undefined) {
    return "";
  }

  return String(value).trim();
}


function toTitleCase(value) {
  return cleanText(value)
    .toLowerCase()
    .replace(/\b\w/g, function(char) {
      return char.toUpperCase();
    });
}


function normalizeEmail(email) {
  return cleanText(email).toLowerCase();
}


function extractDomain(website) {
  let domain = cleanText(website).toLowerCase();

  if (!domain) {
    return "";
  }

  // Remove URL protocol.
  domain = domain.replace(/^https?:\/\//, "");

  // Remove www prefix.
  domain = domain.replace(/^www\./, "");

  // Remove paths, query strings and fragments.
  domain = domain.split(/[/?#]/)[0];

  // Remove port number.
  domain = domain.split(":")[0];

  // Remove trailing dot.
  domain = domain.replace(/\.$/, "");

  return domain;
}


function isValidDomain(domain) {
  if (!domain) {
    return false;
  }

  const domainPattern =
    /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;

  return domainPattern.test(domain);
}


function isValidEmail(email) {
  const emailPattern =
    /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

  if (!emailPattern.test(email)) {
    return false;
  }

  const emailDomain = email.split("@")[1];

  return isValidDomain(emailDomain);
}


function testDataCleaning() {
  Logger.log(toTitleCase("  JOHN SMITH  "));
  Logger.log(normalizeEmail(" JOHN@ALPHA.COM "));
  Logger.log(extractDomain("https://www.ALPHA.com/about"));
  Logger.log(isValidEmail("john@alpha.com"));
}


/* ==========================================================
   4. FREE EMAIL DOMAIN FILTER
   ========================================================== */

function isFreeEmailDomain(domain) {
  const freeDomains = [
    "gmail.com",
    "yahoo.com",
    "outlook.com",
    "hotmail.com",
    "icloud.com",
    "rediffmail.com"
  ];

  return freeDomains.includes(
    cleanText(domain).toLowerCase()
  );
}


/* ==========================================================
   5. COMPANY NORMALIZATION
   ========================================================== */

function getCompanyKey(company) {
  return cleanText(company)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}


/* ==========================================================
   6. REVENUE-FIT SCORING
   Maximum possible score: 100
   ========================================================== */

function calculateOrganizationScore(type) {
  const orgType = cleanText(type).toLowerCase();

  if (
    orgType.includes("training") ||
    orgType.includes("workshop")
  ) {
    return 40;
  }

  if (
    orgType.includes("edtech") ||
    orgType.includes("college")
  ) {
    return 35;
  }

  if (orgType.includes("saas")) {
    return 30;
  }

  if (orgType.includes("msme")) {
    return 25;
  }

  return 0;
}


function calculateTeamSizeScore(size) {
  const teamSize = Number(size);

  if (!Number.isFinite(teamSize) || teamSize <= 0) {
    return 0;
  }

  if (teamSize >= 50) return 30;
  if (teamSize >= 20) return 24;
  if (teamSize >= 10) return 18;

  return 10;
}


function calculateReadinessScore(readiness) {
  const level = cleanText(readiness).toLowerCase();

  if (level === "high") return 30;
  if (level === "medium") return 20;
  if (level === "low") return 10;

  return 0;
}


function calculateRevenueFitScore(
  orgType,
  teamSize,
  readiness
) {
  const organizationScore =
    calculateOrganizationScore(orgType);

  const teamScore =
    calculateTeamSizeScore(teamSize);

  const readinessScore =
    calculateReadinessScore(readiness);

  return organizationScore + teamScore + readinessScore;
}


/* ==========================================================
   7. LEAD CATEGORY ASSIGNMENT
   ========================================================== */

function assignLeadCategory(orgType, totalScore) {
  const type = cleanText(orgType).toLowerCase();

  if (totalScore < 50) {
    return "Needs_Review";
  }

  if (
    type.includes("training") ||
    type.includes("workshop")
  ) {
    return "Workshop_Sponsor";
  }

  if (
    type.includes("edtech") ||
    type.includes("college")
  ) {
    return "Partner_Referral";
  }

  if (
    type.includes("saas") ||
    type.includes("msme")
  ) {
    return "Workflow_Audit";
  }

  return "Needs_Review";
}


/* ==========================================================
   8. LEAD CLEANING, VALIDATION AND DEDUPLICATION
   ========================================================== */

function cleanLeadRecords() {
  const rawSheet = getRequiredSheet(CONFIG.RAW_SHEET);
  const cleanSheet = getRequiredSheet(CONFIG.CLEAN_SHEET);
  const reviewSheet = getRequiredSheet(CONFIG.REVIEW_SHEET);
  const masterSheet = getRequiredSheet(CONFIG.MASTER_SHEET);

  const rawData = rawSheet.getDataRange().getValues();
  const masterData = masterSheet.getDataRange().getValues();

  const cleanedLeads = [];
  const rejectedLeads = [];

  const existingEmails = new Set();
  const existingCompanies = new Set();

  // Load existing master records for duplicate checking.
  for (let i = 1; i < masterData.length; i++) {
    const email = normalizeEmail(masterData[i][2]);

    const company = getCompanyKey(masterData[i][0]);

    const domain = extractDomain(masterData[i][3]);

    if (email) {
      existingEmails.add(email);
    }

    if (
      company &&
      isValidDomain(domain) &&
      !isFreeEmailDomain(domain)
    ) {
      existingCompanies.add(company + "|" + domain);
    }
  }

  // Process each incoming record.
  for (let i = 1; i < rawData.length; i++) {
    const company = toTitleCase(rawData[i][0]);
    const contact = toTitleCase(rawData[i][1]);
    const email = normalizeEmail(rawData[i][2]);

    const domain = extractDomain(rawData[i][3]);

    const orgType = cleanText(rawData[i][4]);
    const teamSize = rawData[i][5];
    const readiness = cleanText(rawData[i][6]);

    const companyKey = getCompanyKey(company);

    const emailDomain = email.includes("@")
      ? email.split("@")[1]
      : "";

    const reasons = [];

    // Required field validation.
    if (!company) {
      reasons.push("Missing company name");
    }

    if (!contact) {
      reasons.push("Missing contact name");
    }

    if (!isValidEmail(email)) {
      reasons.push("Invalid email");
    }

    if (!orgType) {
      reasons.push("Missing organization type");
    }

    if (
      teamSize === "" ||
      !Number.isFinite(Number(teamSize)) ||
      Number(teamSize) <= 0
    ) {
      reasons.push("Invalid team size");
    }

    if (
      !["high", "medium", "low"].includes(
        readiness.toLowerCase()
      )
    ) {
      reasons.push("Invalid automation readiness");
    }

    // Check website domain when a website is provided.
    if (domain && !isValidDomain(domain)) {
      reasons.push("Invalid website domain");
    }

    // Route incomplete or invalid records to review.
    if (reasons.length > 0) {
      rejectedLeads.push([
        company,
        contact,
        email,
        domain,
        reasons.join("; ")
      ]);

      continue;
    }

    // Check duplicates by normalized email.
    const emailDuplicate = existingEmails.has(email);

    // Check duplicates by company and business domain.
    const companyDuplicate =
      domain &&
      !isFreeEmailDomain(domain) &&
      existingCompanies.has(companyKey + "|" + domain);

    if (emailDuplicate || companyDuplicate) {
      rejectedLeads.push([
        company,
        contact,
        email,
        domain,
        "Duplicate record"
      ]);

      continue;
    }

    // Ignore free-mail domains as company-domain signals.
    // They are not used for company-domain matching.
    const score = calculateRevenueFitScore(
      orgType,
      teamSize,
      readiness
    );

    const category = assignLeadCategory(
      orgType,
      score
    );

    cleanedLeads.push([
      company,
      contact,
      email,
      domain,
      orgType,
      Number(teamSize),
      readiness,
      score,
      category
    ]);

    // Add accepted record to the in-memory sets.
    // This also detects duplicates within the current batch.
    existingEmails.add(email);

    if (
      domain &&
      !isFreeEmailDomain(domain)
    ) {
      existingCompanies.add(
        companyKey + "|" + domain
      );
    }
  }

  // Clear old output while preserving the header structure.
  cleanSheet.clearContents();
  reviewSheet.clearContents();

  // Write Clean_Leads headers.
  cleanSheet.getRange(1, 1, 1, 9).setValues([[
    "Company_Name",
    "Contact_Name",
    "Email",
    "Domain",
    "Organization_Type",
    "Team_Size",
    "Automation_Readiness",
    "Revenue_Fit_Score",
    "Lead_Category"
  ]]);

  // Write Review_Needed headers.
  reviewSheet.getRange(1, 1, 1, 5).setValues([[
    "Company_Name",
    "Contact_Name",
    "Email",
    "Domain",
    "Review_Reason"
  ]]);

  // Write accepted records.
  if (cleanedLeads.length > 0) {
    cleanSheet
      .getRange(2, 1, cleanedLeads.length, 9)
      .setValues(cleanedLeads);
  }

  // Write records requiring review.
  if (rejectedLeads.length > 0) {
    reviewSheet
      .getRange(2, 1, rejectedLeads.length, 5)
      .setValues(rejectedLeads);
  }

  Logger.log("New leads: " + cleanedLeads.length);
  Logger.log("Review records: " + rejectedLeads.length);

  return {
    processed: Math.max(0, rawData.length - 1),
    accepted: cleanedLeads.length,
    review: rejectedLeads.length
  };
}


/* ==========================================================
   9. PRIVACY-PRESERVING VERIFICATION FUNNEL
   No contact names or email addresses are copied here.
   ========================================================== */

function createVerificationFunnel() {
  const cleanSheet = getRequiredSheet(CONFIG.CLEAN_SHEET);
  const funnelSheet = getRequiredSheet(CONFIG.FUNNEL_SHEET);

  const data = cleanSheet.getDataRange().getValues();

  const records = [];

  for (let i = 1; i < data.length; i++) {
    records.push([
      data[i][0],
      data[i][8],
      "Pending",
      "Initial Lead Review",
      new Date()
    ]);
  }

  funnelSheet.clearContents();

  funnelSheet.getRange(1, 1, 1, 5).setValues([[
    "Company_Name",
    "Lead_Category",
    "Verification_Status",
    "Touchpoint",
    "Last_Updated"
  ]]);

  if (records.length > 0) {
    funnelSheet
      .getRange(2, 1, records.length, 5)
      .setValues(records);
  }

  Logger.log(
    "Verification funnel records created: " +
    records.length
  );

  return records.length;
}


/* ==========================================================
   10. EXECUTION LOGGING
   ========================================================== */

function logRun(message, status) {
  const logSheet = getRequiredSheet(CONFIG.LOG_SHEET);

  logSheet.appendRow([
    new Date(),
    status,
    message
  ]);
}


/* ==========================================================
   11. DAILY EXECUTION LIMIT
   ========================================================== */

function checkDailyLimit() {
  const properties = PropertiesService.getScriptProperties();

  const today = Utilities.formatDate(
    new Date(),
    Session.getScriptTimeZone(),
    "yyyy-MM-dd"
  );

  const savedDate = properties.getProperty("run_date");

  let runCount = Number(
    properties.getProperty("daily_run_count") || 0
  );

  // Reset count when a new day begins.
  if (savedDate !== today) {
    runCount = 0;
    properties.setProperty("run_date", today);
  }

  if (runCount >= CONFIG.DAILY_RUN_LIMIT) {
    throw new Error(
      "Daily execution limit reached."
    );
  }

  properties.setProperty(
    "daily_run_count",
    String(runCount + 1)
  );
}


/* ==========================================================
   12. EXPONENTIAL BACKOFF RETRY HELPER
   Intended for external API or webhook operations.
   Not used for spreadsheet writes in this version.
   ========================================================== */

function retryOperation(operation, maxAttempts) {
  const attempts = maxAttempts || 3;

  for (let i = 0; i < attempts; i++) {
    try {
      return operation();

    } catch (error) {
      if (i === attempts - 1) {
        throw error;
      }

      const delay = Math.pow(2, i) * 1000;

      Logger.log(
        "Operation failed. Retrying in " +
        delay + " milliseconds."
      );

      Utilities.sleep(delay);
    }
  }
}


/* ==========================================================
   13. MAIN TEST PIPELINE
   LockService prevents overlapping executions.
   ========================================================== */

function runTestPipeline() {
  const lock = LockService.getScriptLock();

  let lockAcquired = false;

  const startTime = new Date();

  try {
    // Prevent two executions from running together.
    if (!lock.tryLock(10000)) {
      logRun(
        "Another execution is already running.",
        "BLOCKED"
      );

      return;
    }

    lockAcquired = true;

    // Check the daily execution limit.
    checkDailyLimit();

    // Run the cleaning and validation process.
    const result = cleanLeadRecords();

    // Create verification funnel records.
    const funnelCount = createVerificationFunnel();

    const duration =
      (new Date() - startTime) / 1000;

    const summary =
      "Processed: " + result.processed +
      " | Accepted: " + result.accepted +
      " | Review: " + result.review +
      " | Funnel records: " + funnelCount +
      " | Duration: " + duration + " seconds";

    logRun(summary, "SUCCESS");

    Logger.log("Pipeline completed successfully.");
    Logger.log(summary);

  } catch (error) {
    Logger.log("Pipeline failed: " + error.message);

    try {
      logRun(error.message, "ERROR");
    } catch (loggingError) {
      Logger.log(
        "Could not write error log: " +
        loggingError.message
      );
    }

  } finally {
    // Always release the lock after execution.
    if (lockAcquired) {
      lock.releaseLock();
    }
  }
}


/* ==========================================================
   14. INTEGRATION CONFIGURATION
   API keys and webhook URLs are stored in Script Properties.
   Placeholder values are treated as not configured.
   ========================================================== */

function getIntegrationConfig() {
  const properties = PropertiesService.getScriptProperties();

  const apiKey = cleanText(
    properties.getProperty("API_KEY")
  );

  const webhookUrl = cleanText(
    properties.getProperty("WEBHOOK_URL")
  );

  return {
    apiKey:
      apiKey && apiKey !== "NOT_CONFIGURED"
        ? apiKey
        : "",

    webhookUrl:
      webhookUrl && webhookUrl !== "NOT_CONFIGURED"
        ? webhookUrl
        : ""
  };
}


function validateIntegrationConfig() {
  const config = getIntegrationConfig();

  Logger.log(
    "API key configured: " + Boolean(config.apiKey)
  );

  Logger.log(
    "Webhook URL configured: " +
    Boolean(config.webhookUrl)
  );
}
