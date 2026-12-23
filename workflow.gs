
/************************************************************
 * B2B LEAD AUTOMATION & VERIFICATION FUNNEL
 * Week 1 Internship Task
 *
 * Uses synthetic/demo data only.
 * Certificate verification is independent of lead routing.
 ************************************************************/

const CONFIG = {
  SHEETS: {
    RAW: "Raw_Sample_Leads",
    MASTER: "Leads_Master",
    CLEAN: "Clean_Leads",
    REVIEW: "Review_Needed",
    FUNNEL: "Verification_Funnel",
    LOGS: "Run_Logs"
  },

  CERTIFICATE_SOURCE_URL:
    "https://raw.githubusercontent.com/ADVYTHA08/b2b-lead-automation/main/certificates.json",

  DAILY_LIMIT: 50,
  MAX_RETRIES: 3,

  FREE_EMAIL_DOMAINS: [
    "gmail.com",
    "yahoo.com",
    "yahoo.co.in",
    "outlook.com",
    "hotmail.com",
    "icloud.com",
    "rediffmail.com",
    "protonmail.com"
  ],

  CERTIFICATE_ONLY_RECORDS: [
    {
      company: "Gamma Systems",
      certificateId: "DEMO-CERT-001"
    }
  ]
};

const HEADERS = {
  RAW: [
    "Company_Name", "Contact_Name", "Email", "Root_Domain",
    "Organization_Type", "Team_Size", "Automation_Readiness",
    "Lead_Source"
  ],

  MASTER: [
    "Company_Name", "Contact_Name", "Email", "Root_Domain"
  ],

  CLEAN: [
    "Company_Name", "Contact_Name", "Email", "Root_Domain",
    "Organization_Type", "Team_Size", "Automation_Readiness",
    "Lead_Source", "Revenue_Fit_Score", "Lead_Category"
  ],

  REVIEW: [
    "Company_Name", "Contact_Name", "Email", "Root_Domain",
    "Organization_Type", "Team_Size", "Automation_Readiness",
    "Lead_Source", "Review_Reason"
  ],

  FUNNEL: [
    "Company_Name", "Lead_Category", "Verification_Status",
    "Touchpoint", "Last_Updated", "Certificate_ID",
    "Certificate_Status", "Partner_Referral_Status"
  ],

  LOGS: [
    "Timestamp", "Status", "Message"
  ]
};


/******************** BASIC HELPERS ********************/

function getSheet(name) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet()
    .getSheetByName(name);

  if (!sheet) {
    throw new Error("Missing sheet: " + name);
  }

  return sheet;
}

function ensureHeaders(sheet, headers) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
  } else {
    const current = sheet.getRange(
      1, 1, 1, headers.length
    ).getValues()[0];

    if (current.join("|") !== headers.join("|")) {
      sheet.getRange(
        1, 1, 1, headers.length
      ).setValues([headers]);
    }
  }
}

function normalizeText(value) {
  return String(value || "").trim().toLowerCase();
}

function titleCase(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\b[a-z]/g, function(letter) {
      return letter.toUpperCase();
    });
}

function normalizeDomain(value) {
  let domain = String(value || "").trim().toLowerCase();

  domain = domain.replace(/^https?:\/\//, "");
  domain = domain.replace(/^www\./, "");
  domain = domain.split("/")[0];
  domain = domain.split(":")[0];

  return domain;
}

function extractRootDomain(value) {
  return normalizeDomain(value);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getEmailDomain(email) {
  const parts = String(email || "").toLowerCase().split("@");

  return parts.length === 2 ? parts[1] : "";
}

function isFreeEmail(email) {
  return CONFIG.FREE_EMAIL_DOMAINS.includes(
    getEmailDomain(email)
  );
}

function logRun(status, message) {
  const sheet = getSheet(CONFIG.SHEETS.LOGS);
  ensureHeaders(sheet, HEADERS.LOGS);

  sheet.appendRow([
    new Date(),
    status,
    message
  ]);
}


/******************** DATA VALIDATION ********************/

function validateLead(lead) {
  const reasons = [];

  if (!lead.company) {
    reasons.push("Company name is missing");
  }

  if (!lead.contact) {
    reasons.push("Contact name is missing");
  }

  if (!lead.email || !isValidEmail(lead.email)) {
    reasons.push("Invalid or missing email");
  } else if (isFreeEmail(lead.email)) {
    reasons.push(
      "Free email domain cannot verify company identity"
    );
  }

  if (!lead.domain) {
    reasons.push("Company domain is missing");
  }

  if (
    lead.email &&
    isValidEmail(lead.email) &&
    lead.domain &&
    !isFreeEmail(lead.email) &&
    getEmailDomain(lead.email) !== lead.domain
  ) {
    reasons.push("Email domain does not match company domain");
  }

  if (!lead.organizationType) {
    reasons.push("Organization type is missing");
  }

  if (
    lead.teamSize === "" ||
    isNaN(Number(lead.teamSize)) ||
    Number(lead.teamSize) < 0
  ) {
    reasons.push("Invalid team size");
  }

  if (!lead.readiness) {
    reasons.push("Automation readiness is missing");
  }

  return reasons;
}


/******************** REVENUE-FIT SCORING ********************/

function calculateRevenueFit(organizationType, teamSize, readiness) {

  // Normalize organization type to lowercase so that
  // SaaS, Saas, SAAS, EdTech, Edtech, etc. match correctly.

  const orgScores = {
    "saas": 35,
    "edtech": 30,
    "training": 30,
    "college": 25,
    "msme": 20
  };

  const organizationKey = String(organizationType || "")
    .trim()
    .toLowerCase();

  const organizationScore = orgScores[organizationKey] || 15;

  // Team-size scoring

  const size = Number(teamSize);

  let teamScore = 10;

  if (size > 60) {
    teamScore = 30;
  } else if (size > 40) {
    teamScore = 25;
  } else if (size > 20) {
    teamScore = 20;
  } else if (size > 10) {
    teamScore = 15;
  }

  // Automation-readiness scoring

  const readinessScores = {
    "high": 35,
    "medium": 22,
    "low": 10
  };

  const readinessKey = String(readiness || "")
    .trim()
    .toLowerCase();

  const readinessScore = readinessScores[readinessKey] || 10;

  return Math.min(
    100,
    organizationScore + teamScore + readinessScore
  );
}

function classifyLead(score, source) {
  if (normalizeText(source) === "referral") {
    return "Partner_Referral";
  }

  if (score >= 65) {
    return "Workshop_Sponsor";
  }

  if (score >= 45) {
    return "Workflow_Audit";
  }

  return "Needs_Review";
}


/******************** DUPLICATE DETECTION ********************/

function getMasterRecords() {
  const sheet = getSheet(CONFIG.SHEETS.MASTER);

  if (sheet.getLastRow() < 2) {
    return [];
  }

  return sheet.getRange(
    2, 1, sheet.getLastRow() - 1, 4
  ).getValues();
}

function findDuplicateReason(
  lead,
  masterRecords,
  seenEmails,
  seenCompanies
) {
  const email = normalizeText(lead.email);

  const companyKey =
    normalizeText(lead.company) + "|" +
    normalizeDomain(lead.domain);

  for (let i = 0; i < masterRecords.length; i++) {
    const existingEmail = normalizeText(masterRecords[i][2]);

    const existingCompanyKey =
      normalizeText(masterRecords[i][0]) + "|" +
      normalizeDomain(masterRecords[i][3]);

    if (email && email === existingEmail) {
      return "Email already exists in Leads_Master";
    }

    if (
      lead.domain &&
      companyKey === existingCompanyKey
    ) {
      return "Company and domain already exist in Leads_Master";
    }
  }

  if (email && seenEmails.has(email)) {
    return "Duplicate email within uploaded batch";
  }

  if (lead.domain && seenCompanies.has(companyKey)) {
    return "Duplicate company and domain within uploaded batch";
  }

  return "";
}


/******************** LEAD CLEANING ********************/

function cleanLeadRecords() {
  const rawSheet = getSheet(CONFIG.SHEETS.RAW);
  const cleanSheet = getSheet(CONFIG.SHEETS.CLEAN);
  const reviewSheet = getSheet(CONFIG.SHEETS.REVIEW);

  ensureHeaders(rawSheet, HEADERS.RAW);
  ensureHeaders(cleanSheet, HEADERS.CLEAN);
  ensureHeaders(reviewSheet, HEADERS.REVIEW);

  const lastRow = rawSheet.getLastRow();

  cleanSheet.clearContents();
  reviewSheet.clearContents();

  cleanSheet.appendRow(HEADERS.CLEAN);
  reviewSheet.appendRow(HEADERS.REVIEW);

  if (lastRow < 2) {
    return {
      processed: 0,
      accepted: 0,
      review: 0,
      duplicates: 0
    };
  }

  const rawData = rawSheet.getRange(
    2, 1, lastRow - 1, HEADERS.RAW.length
  ).getValues();

  const masterRecords = getMasterRecords();

  const seenEmails = new Set();
  const seenCompanies = new Set();

  const cleanRows = [];
  const reviewRows = [];

  let duplicates = 0;

  rawData.forEach(function(row) {

    if (row.every(function(value) {
      return String(value).trim() === "";
    })) {
      return;
    }

    const lead = {
      company: titleCase(row[0]),
      contact: titleCase(row[1]),
      email: String(row[2] || "").trim().toLowerCase(),
      domain: extractRootDomain(row[3]),
      organizationType: titleCase(row[4]),
      teamSize: row[5],
      readiness: titleCase(row[6]),
      source: titleCase(row[7])
    };

    const reasons = validateLead(lead);

    const duplicateReason = findDuplicateReason(
      lead,
      masterRecords,
      seenEmails,
      seenCompanies
    );

    if (duplicateReason) {
      reasons.push(duplicateReason);
      duplicates++;
    }

    if (lead.email) {
      seenEmails.add(normalizeText(lead.email));
    }

    if (lead.domain && lead.company) {
      seenCompanies.add(
        normalizeText(lead.company) + "|" +
        normalizeDomain(lead.domain)
      );
    }

    if (reasons.length > 0) {
      reviewRows.push([
        lead.company,
        lead.contact,
        lead.email,
        lead.domain,
        lead.organizationType,
        lead.teamSize,
        lead.readiness,
        lead.source,
        reasons.join("; ")
      ]);

      return;
    }

    const score = calculateRevenueFit(
      lead.organizationType,
      lead.teamSize,
      lead.readiness
    );

    const category = classifyLead(score, lead.source);

    cleanRows.push([
      lead.company,
      lead.contact,
      lead.email,
      lead.domain,
      lead.organizationType,
      Number(lead.teamSize),
      lead.readiness,
      lead.source,
      score,
      category
    ]);
  });

  if (cleanRows.length > 0) {
    cleanSheet.getRange(
      2, 1, cleanRows.length, HEADERS.CLEAN.length
    ).setValues(cleanRows);
  }

  if (reviewRows.length > 0) {
    reviewSheet.getRange(
      2, 1, reviewRows.length, HEADERS.REVIEW.length
    ).setValues(reviewRows);
  }

  return {
    processed: cleanRows.length + reviewRows.length,
    accepted: cleanRows.length,
    review: reviewRows.length,
    duplicates: duplicates
  };
}


/******************** VERIFICATION FUNNEL ********************/

function createVerificationFunnel() {
  const cleanSheet = getSheet(CONFIG.SHEETS.CLEAN);
  const funnelSheet = getSheet(CONFIG.SHEETS.FUNNEL);

  ensureHeaders(funnelSheet, HEADERS.FUNNEL);

  // Preserve existing certificate IDs and statuses.

  const existingRecords = {};

  if (funnelSheet.getLastRow() > 1) {
    const oldRows = funnelSheet.getRange(
      2, 1,
      funnelSheet.getLastRow() - 1,
      HEADERS.FUNNEL.length
    ).getValues();

    oldRows.forEach(function(row) {
      const key = normalizeText(row[0]);

      if (key) {
        existingRecords[key] = {
          certificateId: row[5] || "",
          certificateStatus: row[6] || "NOT_ASSIGNED",
          verificationStatus: row[2] || "Pending",
          partnerStatus: row[7] || "NOT_APPLICABLE"
        };
      }
    });
  }

  const output = [];
  const includedCompanies = new Set();

  if (cleanSheet.getLastRow() > 1) {
    const cleanRows = cleanSheet.getRange(
      2, 1,
      cleanSheet.getLastRow() - 1,
      HEADERS.CLEAN.length
    ).getValues();

    cleanRows.forEach(function(row) {
      const company = row[0];
      const category = row[9];

      const key = normalizeText(company);
      const old = existingRecords[key] || {};

      const isReferral = category === "Partner_Referral";

      output.push([
        company,
        category,
        old.verificationStatus || "Pending",
        isReferral ? "Partner Referral" : "Initial Lead Review",
        new Date(),
        old.certificateId || "",
        old.certificateStatus || "NOT_ASSIGNED",
        isReferral
          ? (old.partnerStatus === "NOT_APPLICABLE"
              ? "Pending"
              : old.partnerStatus || "Pending")
          : "NOT_APPLICABLE"
      ]);

      includedCompanies.add(key);
    });
  }

  // Retain independent certificate-only records.

  CONFIG.CERTIFICATE_ONLY_RECORDS.forEach(function(record) {
    const key = normalizeText(record.company);

    if (!includedCompanies.has(key)) {
      const old = existingRecords[key] || {};

      output.push([
        record.company,
        "CERTIFICATE_ONLY",
        old.verificationStatus || "Pending",
        "Certificate Verification Only",
        new Date(),
        old.certificateId || record.certificateId,
        old.certificateStatus || "PENDING",
        "NOT_APPLICABLE"
      ]);

      includedCompanies.add(key);
    }
  });

  funnelSheet.clearContents();
  funnelSheet.appendRow(HEADERS.FUNNEL);

  if (output.length > 0) {
    funnelSheet.getRange(
      2, 1, output.length, HEADERS.FUNNEL.length
    ).setValues(output);
  }

  return output.length;
}


/******************** EXTERNAL LOOKUP & RETRIES ********************/

function retryOperation(operation, maxRetries) {
  const retries = maxRetries || CONFIG.MAX_RETRIES;

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return operation();
    } catch (error) {
      if (attempt === retries - 1) {
        throw error;
      }

      const delay = Math.pow(2, attempt) * 1000;
      Utilities.sleep(delay);
    }
  }
}

function getIntegrationConfig() {
  const properties = PropertiesService.getScriptProperties();

  return {
    certificateUrl:
      properties.getProperty("CERTIFICATE_SOURCE_URL") ||
      CONFIG.CERTIFICATE_SOURCE_URL,

    apiKey: properties.getProperty("API_KEY") || "",

    webhookUrl: properties.getProperty("WEBHOOK_URL") || ""
  };
}

function fetchCertificateRecords() {
  const settings = getIntegrationConfig();

  if (!settings.certificateUrl) {
    throw new Error("Certificate source URL is not configured");
  }

  return retryOperation(function() {
    const response = UrlFetchApp.fetch(
      settings.certificateUrl,
      {
        method: "get",
        muteHttpExceptions: true
      }
    );

    const statusCode = response.getResponseCode();

    if (statusCode < 200 || statusCode >= 300) {
      throw new Error(
        "Certificate source returned HTTP " + statusCode
      );
    }

    const parsed = JSON.parse(response.getContentText());

    if (!parsed.records || !Array.isArray(parsed.records)) {
      throw new Error("Invalid certificates.json format");
    }

    return parsed.records;
  });
}

function verifyCertificate(certificateId) {
  if (!certificateId) {
    return {
      status: "NOT_ASSIGNED",
      certificate_id: ""
    };
  }

  const records = fetchCertificateRecords();

  const match = records.find(function(record) {
    return String(record.certificate_id).trim() ===
      String(certificateId).trim();
  });

  if (!match) {
    return {
      status: "NOT_FOUND",
      certificate_id: certificateId
    };
  }

  return {
    status: match.status || "UNKNOWN",
    certificate_id: match.certificate_id,
    program: match.program || "",
    issuer: match.issuer || "",
    issue_date: match.issue_date || ""
  };
}

function syncVerificationStatuses() {
  const sheet = getSheet(CONFIG.SHEETS.FUNNEL);

  if (sheet.getLastRow() < 2) {
    return 0;
  }

  const records = fetchCertificateRecords();

  const certificateMap = {};

  records.forEach(function(record) {
    certificateMap[String(record.certificate_id).trim()] =
      String(record.status || "UNKNOWN").toUpperCase();
  });

  const data = sheet.getRange(
    2, 1,
    sheet.getLastRow() - 1,
    HEADERS.FUNNEL.length
  ).getValues();

  let updated = 0;

  data.forEach(function(row) {
    const certificateId = String(row[5] || "").trim();

    if (!certificateId) {
      row[6] = "NOT_ASSIGNED";
    } else {
      row[6] = certificateMap[certificateId] || "NOT_FOUND";
      updated++;
    }
  });

  sheet.getRange(
    2, 1, data.length, HEADERS.FUNNEL.length
  ).setValues(data);

  return updated;
}


/******************** OPTIONAL WEBHOOK ********************/

function sendWebhookNotification(payload) {
  const settings = getIntegrationConfig();

  if (!settings.webhookUrl) {
    Logger.log("Webhook skipped: URL is not configured.");

    return {
      status: "SKIPPED",
      reason: "Webhook URL is not configured"
    };
  }

  return retryOperation(function() {
    const response = UrlFetchApp.fetch(
      settings.webhookUrl,
      {
        method: "post",
        contentType: "application/json",
        payload: JSON.stringify(payload),
        muteHttpExceptions: true
      }
    );

    const code = response.getResponseCode();

    if (code < 200 || code >= 300) {
      throw new Error("Webhook failed with HTTP " + code);
    }

    return {
      status: "SUCCESS",
      responseCode: code
    };
  });
}


/******************** DAILY RUN GUARD ********************/

function checkDailyLimit() {
  const properties = PropertiesService.getScriptProperties();

  const today = Utilities.formatDate(
    new Date(),
    Session.getScriptTimeZone(),
    "yyyy-MM-dd"
  );

  const storedDate = properties.getProperty("run_date");

  let count = Number(
    properties.getProperty("daily_run_count") || 0
  );

  if (storedDate !== today) {
    count = 0;
    properties.setProperty("run_date", today);
  }

  if (count >= CONFIG.DAILY_LIMIT) {
    throw new Error("Daily execution limit reached");
  }

  properties.setProperty(
    "daily_run_count",
    String(count + 1)
  );
}


/******************** MAIN PIPELINE ********************/

function runTestPipeline() {
  const lock = LockService.getScriptLock();

  if (!lock.tryLock(10000)) {
    throw new Error(
      "Another pipeline execution is already running"
    );
  }

  const start = new Date();

  try {
    checkDailyLimit();

    const cleaning = cleanLeadRecords();

    const funnelCount = createVerificationFunnel();

    const verificationCount = syncVerificationStatuses();

    const duration =
      (new Date().getTime() - start.getTime()) / 1000;

    const message =
      "Processed: " + cleaning.processed +
      " | Accepted: " + cleaning.accepted +
      " | Review: " + cleaning.review +
      " | Duplicates: " + cleaning.duplicates +
      " | Funnel records: " + funnelCount +
      " | Certificates checked: " + verificationCount +
      " | Duration: " + duration.toFixed(2) + " seconds";

    Logger.log(message);
    logRun("SUCCESS", message);

    return message;

  } catch (error) {
    Logger.log("Pipeline failed: " + error.message);
    logRun("ERROR", error.message);
    throw error;

  } finally {
    lock.releaseLock();
  }
}


/******************** TEST FUNCTIONS ********************/

function testConnection() {
  const spreadsheet =
    SpreadsheetApp.getActiveSpreadsheet();

  Logger.log({
    spreadsheet: spreadsheet.getName(),
    sheets: spreadsheet.getSheets().map(function(sheet) {
      return sheet.getName();
    })
  });
}

function testCertificateVerification() {
  const result = verifyCertificate("DEMO-CERT-001");

  Logger.log(JSON.stringify(result, null, 2));
}

function testCertificateEdgeCases() {
  Logger.log(
    JSON.stringify(verifyCertificate("INVALID-DEMO-ID"), null, 2)
  );

  Logger.log(
    JSON.stringify(verifyCertificate(""), null, 2)
  );
}

function testLeadClassification() {
  Logger.log(
    "Referral: " + classifyLead(90, "Referral")
  );

  Logger.log(
    "High fit: " + classifyLead(85, "Website")
  );

  Logger.log(
    "Medium fit: " + classifyLead(55, "LinkedIn")
  );

  Logger.log(
    "Low fit: " + classifyLead(40, "LinkedIn")
  );
}

// Tests organization scoring with different letter cases.

function testRevenueFitScoring() {
  const tests = [
    {
      name: "SaaS",
      score: calculateRevenueFit("SaaS", 15, "Medium"),
      expected: 72
    },
    {
      name: "EdTech",
      score: calculateRevenueFit("Edtech", 35, "High"),
      expected: 85
    },
    {
      name: "Training",
      score: calculateRevenueFit("Training", 25, "High"),
      expected: 85
    },
    {
      name: "College",
      score: calculateRevenueFit("College", 100, "High"),
      expected: 90
    },
    {
      name: "MSME",
      score: calculateRevenueFit("Msme", 8, "Low"),
      expected: 40
    }
  ];

  tests.forEach(function(test) {
    const result =
      test.score === test.expected ? "PASS" : "FAIL";

    Logger.log(
      test.name + " | Actual: " + test.score +
      " | Expected: " + test.expected +
      " | " + result
    );
  });
}

function testRetryMechanism() {
  let attempts = 0;

  const result = retryOperation(function() {
    attempts++;

    if (attempts < 3) {
      throw new Error("Simulated temporary failure");
    }

    return "Success on attempt " + attempts;
  });

  Logger.log(result);
}

function testIntegrationConfiguration() {
  const settings = getIntegrationConfig();

  Logger.log({
    certificateUrlConfigured: !!settings.certificateUrl,
    apiKeyConfigured: !!settings.apiKey,
    webhookConfigured: !!settings.webhookUrl
  });
}
