
/***************************************************************
 * WEEK 2: AUTOMATED OUTREACH DISPATCH, WEBHOOK & SLA ENGINE
 * Task ID: TSK-FACFFF7F
 *
 * Safety:
 * DRY_RUN = true means no real emails are sent.
 * All test data should be synthetic.
 ***************************************************************/

const W2_CONFIG = {
  CLEAN_SHEET: "Clean_Leads",
  TEMPLATE_SHEET: "Outreach_Pitch_Template",
  QUEUE_SHEET: "Outreach_Queue",
  ESCALATION_SHEET: "Escalations",
  WEBHOOK_EVENTS_SHEET: "Webhook_Events",
  LOG_SHEET: "Week2_Run_Logs",
  SCORE_THRESHOLD: 70,
  SLA_HOURS: 48,
  DRY_RUN: true
};

const W2_CLEAN_HEADERS = [
  "Company_Name", "Email", "Revenue_Fit_Score", "Lead_Category",
  "Lead_ID", "Outreach_Status", "Queued_At", "Dispatched_At",
  "Response_Status", "Last_Event_ID"
];

const W2_QUEUE_HEADERS = [
  "Lead_ID", "Company_Name", "Email", "Lead_Category",
  "Outreach_Status", "Subject", "Message", "Created_At",
  "Dispatched_At", "Error"
];

const W2_ESCALATION_HEADERS = [
  "Lead_ID", "Company_Name", "Email", "Dispatched_At",
  "SLA_Breach_At", "Escalation_Status", "Created_At"
];

const W2_EVENT_HEADERS = [
  "Event_ID", "Lead_ID", "Event_Type", "Received_At", "Result"
];

const W2_LOG_HEADERS = [
  "Timestamp", "Function", "Total_Leads", "Eligible_Leads",
  "Processed", "Skipped", "Duration_Seconds", "Status", "Details"
];


/* ============================================================
   1. INITIALIZATION
   ============================================================ */

function w2Initialize() {
  const props = PropertiesService.getScriptProperties();

  props.setProperty("DRY_RUN", "true");

  if (!props.getProperty("WEBHOOK_TOKEN")) {
    props.setProperty(
      "WEBHOOK_TOKEN",
      Utilities.getUuid() + Utilities.getUuid()
    );
  }

  w2GetOrCreateSheet(W2_CONFIG.QUEUE_SHEET, W2_QUEUE_HEADERS);
  w2GetOrCreateSheet(W2_CONFIG.ESCALATION_SHEET, W2_ESCALATION_HEADERS);
  w2GetOrCreateSheet(W2_CONFIG.WEBHOOK_EVENTS_SHEET, W2_EVENT_HEADERS);
  w2GetOrCreateSheet(W2_CONFIG.LOG_SHEET, W2_LOG_HEADERS);

  Logger.log("Week 2 initialization completed.");
  Logger.log("DRY_RUN: " + props.getProperty("DRY_RUN"));
  Logger.log("Webhook token configured: true");
}


/* ============================================================
   2. MAIN PIPELINE
   ============================================================ */

function runWeek2Pipeline() {
  Logger.log("Starting Week 2 Pipeline...");

  w2PrepareOutreachQueue();

  Logger.log("Week 2 Pipeline Completed.");
}


/* ============================================================
   3. PREPARE OUTREACH QUEUE
   ============================================================ */

function w2PrepareOutreachQueue() {
  const started = Date.now();
  const lock = LockService.getScriptLock();

  if (!lock.tryLock(30000)) {
    throw new Error("Could not obtain pipeline lock.");
  }

  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const clean = ss.getSheetByName(W2_CONFIG.CLEAN_SHEET);
    const queue = w2GetOrCreateSheet(
      W2_CONFIG.QUEUE_SHEET,
      W2_QUEUE_HEADERS
    );

    if (!clean) throw new Error("Clean_Leads sheet not found.");

    const data = clean.getDataRange().getValues();
    if (data.length < 2) throw new Error("No lead records found.");

    const map = w2BuildHeaderMap(data[0]);
    w2ValidateHeaders(map, W2_CLEAN_HEADERS);

    const templates = w2LoadTemplates();
    const existing = w2GetExistingQueueIds(queue);

    let eligible = 0;
    let queued = 0;
    let skipped = 0;
    const queueRows = [];
    const updates = [];

    for (let r = 1; r < data.length; r++) {
      const row = data[r];
      const score = Number(row[map.Revenue_Fit_Score]);
      const id = String(row[map.Lead_ID] || "").trim();
      const status = String(row[map.Outreach_Status] || "").trim();

      if (score >= W2_CONFIG.SCORE_THRESHOLD) eligible++;

      if (
        !id ||
        score < W2_CONFIG.SCORE_THRESHOLD ||
        status !== "NEW" ||
        existing.has(id)
      ) {
        skipped++;
        continue;
      }

      const category = String(row[map.Lead_Category] || "").trim();
      const company = String(row[map.Company_Name] || "").trim();
      const email = String(row[map.Email] || "").trim();

      if (!email || !company) {
        skipped++;
        continue;
      }

      const template = templates[category] || templates.DEFAULT;
      const subject = "Exploring an opportunity with " + company;
      const message =
        "Hello,\n\n" +
        template.pitch.replace(/\{company\}/g, company) +
        "\n\n" +
        template.followup +
        "\n\nRegards,\nBusiness Development Team";

      const now = new Date();

      queueRows.push([
        id, company, email, category, "QUEUED",
        subject, message, now, "", ""
      ]);

      updates.push({
        rowNumber: r + 1,
        status: "QUEUED",
        queuedAt: now
      });

      existing.add(id);
      queued++;
    }

    if (queueRows.length) {
      queue.getRange(
        queue.getLastRow() + 1,
        1,
        queueRows.length,
        W2_QUEUE_HEADERS.length
      ).setValues(queueRows);

      updates.forEach(u => {
        clean.getRange(u.rowNumber, map.Outreach_Status + 1).setValue(u.status);
        clean.getRange(u.rowNumber, map.Queued_At + 1).setValue(u.queuedAt);
      });
    }

    const duration = (Date.now() - started) / 1000;

    w2Log(
      "w2PrepareOutreachQueue",
      data.length - 1,
      eligible,
      queued,
      skipped,
      duration,
      "SUCCESS",
      "Eligible leads added to Outreach_Queue."
    );

    Logger.log("Total leads: " + (data.length - 1));
    Logger.log("Eligible leads: " + eligible);
    Logger.log("Queued leads: " + queued);
    Logger.log("Skipped leads: " + skipped);
    Logger.log("Dry run: " + w2IsDryRun());

  } catch (err) {
    w2LogError("w2PrepareOutreachQueue", err);
    throw err;
  } finally {
    lock.releaseLock();
  }
}


/* ============================================================
   4. DISPATCH ENGINE
   ============================================================ */

function dispatchOutreach() {
  const started = Date.now();
  const lock = LockService.getScriptLock();

  if (!lock.tryLock(30000)) {
    throw new Error("Could not obtain dispatch lock.");
  }

  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const queue = ss.getSheetByName(W2_CONFIG.QUEUE_SHEET);
    const clean = ss.getSheetByName(W2_CONFIG.CLEAN_SHEET);

    if (!queue || !clean) {
      throw new Error("Required sheets are missing.");
    }

    const queueData = queue.getDataRange().getValues();
    const cleanData = clean.getDataRange().getValues();

    if (queueData.length < 2) {
      Logger.log("No queued outreach messages.");
      return;
    }

    const qMap = w2BuildHeaderMap(queueData[0]);
    const cMap = w2BuildHeaderMap(cleanData[0]);

    w2ValidateHeaders(qMap, W2_QUEUE_HEADERS);
    w2ValidateHeaders(cMap, W2_CLEAN_HEADERS);

    const cleanRows = {};
    for (let r = 1; r < cleanData.length; r++) {
      cleanRows[String(cleanData[r][cMap.Lead_ID])] = r + 1;
    }

    const dryRun = w2IsDryRun();
    let processed = 0;
    let skipped = 0;
    let failures = 0;

    let quota = dryRun ? Infinity : MailApp.getRemainingDailyQuota();

    for (let r = 1; r < queueData.length; r++) {
      const row = queueData[r];
      const status = String(row[qMap.Outreach_Status] || "");
      const leadId = String(row[qMap.Lead_ID] || "");

      // Only QUEUED messages can be dispatched.
      if (status !== "QUEUED") {
        skipped++;
        continue;
      }

      const email = String(row[qMap.Email] || "");
      const subject = String(row[qMap.Subject] || "");
      const message = String(row[qMap.Message] || "");

      if (!leadId || !email || !subject || !message) {
        queue.getRange(r + 1, qMap.Error + 1).setValue(
          "Missing required dispatch information."
        );
        failures++;
        continue;
      }

      if (!dryRun && quota < 1) {
        queue.getRange(r + 1, qMap.Error + 1).setValue(
          "Mail quota unavailable."
        );
        failures++;
        break;
      }

      try {
        if (!dryRun) {
          // Do not automatically retry sendEmail. A timeout could occur
          // after delivery, and retrying could send a duplicate email.
          MailApp.sendEmail({
            to: email,
            subject: subject,
            body: message
          });
          quota--;
        }

        const now = new Date();
        const dispatchLabel = dryRun
          ? "DISPATCHED (DRY RUN SIMULATION)"
          : "DISPATCHED";

        queue.getRange(r + 1, qMap.Outreach_Status + 1)
          .setValue("DISPATCHED");

        queue.getRange(r + 1, qMap.Dispatched_At + 1)
          .setValue(now);

        queue.getRange(r + 1, qMap.Error + 1)
          .setValue(dryRun ? "DRY_RUN_SIMULATED" : "");

        const cleanRow = cleanRows[leadId];

        if (cleanRow) {
          clean.getRange(cleanRow, cMap.Outreach_Status + 1)
            .setValue("DISPATCHED");

          clean.getRange(cleanRow, cMap.Dispatched_At + 1)
            .setValue(now);
        }

        Logger.log(dispatchLabel + ": " + leadId);
        processed++;

      } catch (err) {
        queue.getRange(r + 1, qMap.Error + 1)
          .setValue(String(err.message || err));
        failures++;
        Logger.log("Dispatch error for " + leadId + ": " + err);
      }
    }

    const duration = (Date.now() - started) / 1000;

    w2Log(
      "dispatchOutreach",
      queueData.length - 1,
      processed,
      processed,
      skipped,
      duration,
      failures ? "PARTIAL_FAILURE" : "SUCCESS",
      "Failures: " + failures + "; Dry run: " + dryRun
    );

    Logger.log("DISPATCH COMPLETED");
    Logger.log("Processed: " + processed);
    Logger.log("Skipped: " + skipped);
    Logger.log("Failures: " + failures);
    Logger.log("DRY_RUN: " + dryRun);

  } catch (err) {
    w2LogError("dispatchOutreach", err);
    throw err;
  } finally {
    lock.releaseLock();
  }
}


/* ============================================================
   5. WEBHOOK ENDPOINT
   ============================================================ */

function doPost(e) {
  const lock = LockService.getScriptLock();

  try {
    if (!e || !e.postData || !e.postData.contents) {
      return w2WebhookResponse(false, "Missing request body.");
    }

    const payload = JSON.parse(e.postData.contents);
    const expectedToken =
      PropertiesService.getScriptProperties().getProperty("WEBHOOK_TOKEN");

    if (!expectedToken || payload.token !== expectedToken) {
      return w2WebhookResponse(false, "Unauthorized request.");
    }

    const eventId = String(payload.event_id || "").trim();
    const leadId = String(payload.lead_id || "").trim();
    const eventType = String(payload.event_type || "").trim();

    const allowed = [
      "partner_reply",
      "meeting_booked",
      "bounce"
    ];

    if (!eventId || !leadId || !allowed.includes(eventType)) {
      return w2WebhookResponse(false, "Invalid event details.");
    }

    if (!lock.tryLock(30000)) {
      return w2WebhookResponse(false, "System busy. Retry later.");
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const clean = ss.getSheetByName(W2_CONFIG.CLEAN_SHEET);
    const events = w2GetOrCreateSheet(
      W2_CONFIG.WEBHOOK_EVENTS_SHEET,
      W2_EVENT_HEADERS
    );

    const eventData = events.getDataRange().getValues();

    for (let r = 1; r < eventData.length; r++) {
      if (String(eventData[r][0]) === eventId) {
        return w2WebhookResponse(true, "Duplicate event ignored.");
      }
    }

    const data = clean.getDataRange().getValues();
    const map = w2BuildHeaderMap(data[0]);
    w2ValidateHeaders(map, W2_CLEAN_HEADERS);

    let targetRow = -1;

    for (let r = 1; r < data.length; r++) {
      if (String(data[r][map.Lead_ID]) === leadId) {
        targetRow = r + 1;
        break;
      }
    }

    if (targetRow === -1) {
      return w2WebhookResponse(false, "Lead not found.");
    }

    const currentStatus = String(
      clean.getRange(targetRow, map.Outreach_Status + 1).getValue()
    );

    if (!["DISPATCHED", "ESCALATED"].includes(currentStatus)) {
      return w2WebhookResponse(
        false,
        "Lead is not in a dispatchable response state."
      );
    }

    let newStatus;
    let responseStatus;

    if (eventType === "partner_reply") {
      newStatus = "REPLIED";
      responseStatus = "REPLIED";
    } else if (eventType === "meeting_booked") {
      newStatus = "REPLIED";
      responseStatus = "MEETING_BOOKED";
    } else {
      newStatus = currentStatus;
      responseStatus = "BOUNCED";
    }

    clean.getRange(targetRow, map.Outreach_Status + 1)
      .setValue(newStatus);

    clean.getRange(targetRow, map.Response_Status + 1)
      .setValue(responseStatus);

    clean.getRange(targetRow, map.Last_Event_ID + 1)
      .setValue(eventId);

    events.appendRow([
      eventId,
      leadId,
      eventType,
      new Date(),
      "PROCESSED"
    ]);

    w2Log(
      "doPost",
      1,
      1,
      1,
      0,
      0,
      "SUCCESS",
      "Event: " + eventType + "; Lead: " + leadId
    );

    Logger.log("Webhook processed: " + eventType + " for " + leadId);

    return w2WebhookResponse(true, "Webhook processed successfully.");

  } catch (err) {
    Logger.log("Webhook error: " + err);
    return w2WebhookResponse(false, "Webhook processing failed.");
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}


function w2WebhookResponse(success, message) {
  return ContentService
    .createTextOutput(JSON.stringify({
      success: success,
      message: message,
      timestamp: new Date().toISOString()
    }))
    .setMimeType(ContentService.MimeType.JSON);
}


/* ============================================================
   6. SLA ESCALATION ENGINE
   ============================================================ */

function checkSlaBreaches() {
  const lock = LockService.getScriptLock();

  if (!lock.tryLock(30000)) {
    Logger.log("SLA check skipped: lock unavailable.");
    return 0;
  }

  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const clean = ss.getSheetByName(W2_CONFIG.CLEAN_SHEET);
    const escalations = w2GetOrCreateSheet(
      W2_CONFIG.ESCALATION_SHEET,
      W2_ESCALATION_HEADERS
    );

    const data = clean.getDataRange().getValues();
    const map = w2BuildHeaderMap(data[0]);
    w2ValidateHeaders(map, W2_CLEAN_HEADERS);

    const existingData = escalations.getDataRange().getValues();
    const existingIds = new Set();

    for (let r = 1; r < existingData.length; r++) {
      existingIds.add(String(existingData[r][0]));
    }

    const now = new Date();
    const thresholdMs = W2_CONFIG.SLA_HOURS * 60 * 60 * 1000;
    const newRows = [];
    const newEscalations = [];

    for (let r = 1; r < data.length; r++) {
      const row = data[r];
      const leadId = String(row[map.Lead_ID] || "");
      const status = String(row[map.Outreach_Status] || "");
      const response = String(row[map.Response_Status] || "");
      const dispatchedAt = row[map.Dispatched_At];

      if (
        status !== "DISPATCHED" ||
        !(dispatchedAt instanceof Date) ||
        response === "REPLIED" ||
        response === "MEETING_BOOKED" ||
        existingIds.has(leadId)
      ) {
        continue;
      }

      if (now.getTime() - dispatchedAt.getTime() >= thresholdMs) {
        const breachAt = new Date(dispatchedAt.getTime() + thresholdMs);

        const escalation = [
          leadId,
          row[map.Company_Name],
          row[map.Email],
          dispatchedAt,
          breachAt,
          "OPEN",
          now
        ];

        newRows.push(escalation);
        newEscalations.push(escalation);
        existingIds.add(leadId);

        clean.getRange(r + 1, map.Outreach_Status + 1)
          .setValue("ESCALATED");
      }
    }

    if (newRows.length) {
      escalations.getRange(
        escalations.getLastRow() + 1,
        1,
        newRows.length,
        W2_ESCALATION_HEADERS.length
      ).setValues(newRows);

      w2SendEscalationDigest(newEscalations);
    }

    w2Log(
      "checkSlaBreaches",
      data.length - 1,
      newRows.length,
      newRows.length,
      0,
      0,
      "SUCCESS",
      "New SLA breaches: " + newRows.length
    );

    Logger.log("SLA CHECK COMPLETED");
    Logger.log("New SLA breaches: " + newRows.length);

    return newRows.length;

  } catch (err) {
    w2LogError("checkSlaBreaches", err);
    throw err;
  } finally {
    lock.releaseLock();
  }
}


/* ============================================================
   7. SLA DIGEST
   ============================================================ */

function w2SendEscalationDigest(escalations) {
  if (!escalations || !escalations.length) return;

  const lines = escalations.map(row =>
    row[0] + " | " + row[1] +
    " | SLA breach: " + row[4].toISOString()
  );

  const body =
    "The following leads breached the 48-hour SLA:\n\n" +
    lines.join("\n");

  if (w2IsDryRun()) {
    Logger.log("DRY RUN: Escalation digest prepared.");
    Logger.log(body);
    return;
  }

  const recipient = PropertiesService
    .getScriptProperties()
    .getProperty("SLA_ALERT_EMAIL");

  if (!recipient) {
    Logger.log("SLA_ALERT_EMAIL is not configured.");
    return;
  }

  if (MailApp.getRemainingDailyQuota() < 1) {
    Logger.log("Mail quota unavailable. Digest not sent.");
    return;
  }

  // No automatic retry for sendEmail: an uncertain result could
  // otherwise cause duplicate escalation emails.
  MailApp.sendEmail({
    to: recipient,
    subject: "SLA Escalation Alert",
    body: body
  });

  Logger.log("SLA digest email sent.");
}


/* ============================================================
   8. HOURLY SLA TRIGGER
   ============================================================ */

function w2InstallSlaTrigger() {
  const triggers = ScriptApp.getProjectTriggers();

  const exists = triggers.some(
    trigger => trigger.getHandlerFunction() === "checkSlaBreaches"
  );

  if (exists) {
    Logger.log("SLA trigger already exists.");
    return;
  }

  ScriptApp.newTrigger("checkSlaBreaches")
    .timeBased()
    .everyHours(1)
    .create();

  Logger.log("Hourly SLA trigger installed.");
}


/* ============================================================
   9. WEBHOOK TEST
   ============================================================ */

function w2TestWebhook() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const clean = ss.getSheetByName(W2_CONFIG.CLEAN_SHEET);
  const data = clean.getDataRange().getValues();
  const map = w2BuildHeaderMap(data[0]);

  let rowNumber = -1;

  for (let r = 1; r < data.length; r++) {
    if (String(data[r][map.Lead_ID]) === "LEAD-001") {
      rowNumber = r + 1;
      break;
    }
  }

  if (rowNumber === -1) throw new Error("LEAD-001 not found.");

  const original = {
    status: clean.getRange(rowNumber, map.Outreach_Status + 1).getValue(),
    response: clean.getRange(rowNumber, map.Response_Status + 1).getValue(),
    event: clean.getRange(rowNumber, map.Last_Event_ID + 1).getValue()
  };

  const eventId = "TEST-" + Utilities.getUuid();

  try {
    clean.getRange(rowNumber, map.Outreach_Status + 1).setValue("DISPATCHED");

    const token = PropertiesService
      .getScriptProperties()
      .getProperty("WEBHOOK_TOKEN");

    const result = doPost({
      postData: {
        contents: JSON.stringify({
          token: token,
          event_id: eventId,
          lead_id: "LEAD-001",
          event_type: "partner_reply"
        })
      }
    });

    Logger.log(result.getContent());

  } finally {
    clean.getRange(rowNumber, map.Outreach_Status + 1).setValue(original.status);
    clean.getRange(rowNumber, map.Response_Status + 1).setValue(original.response);
    clean.getRange(rowNumber, map.Last_Event_ID + 1).setValue(original.event);

    w2DeleteTestEvent(eventId);

    Logger.log("Original test data restored.");
  }
}


/* ============================================================
   10. SLA TEST
   ============================================================ */

function w2TestSlaEscalation() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const clean = ss.getSheetByName(W2_CONFIG.CLEAN_SHEET);
  const escalationSheet = ss.getSheetByName(W2_CONFIG.ESCALATION_SHEET);

  const data = clean.getDataRange().getValues();
  const map = w2BuildHeaderMap(data[0]);

  let rowNumber = -1;

  for (let r = 1; r < data.length; r++) {
    if (String(data[r][map.Lead_ID]) === "LEAD-001") {
      rowNumber = r + 1;
      break;
    }
  }

  if (rowNumber === -1) throw new Error("LEAD-001 not found.");

  const original = {
    status: clean.getRange(rowNumber, map.Outreach_Status + 1).getValue(),
    dispatched: clean.getRange(rowNumber, map.Dispatched_At + 1).getValue(),
    response: clean.getRange(rowNumber, map.Response_Status + 1).getValue()
  };

  const originalLastRow = escalationSheet.getLastRow();
  const oldIds = new Set();

  if (originalLastRow > 1) {
    escalationSheet.getRange(2, 1, originalLastRow - 1, 1)
      .getValues()
      .forEach(row => oldIds.add(String(row[0])));
  }

  try {
    clean.getRange(rowNumber, map.Outreach_Status + 1).setValue("DISPATCHED");
    clean.getRange(rowNumber, map.Dispatched_At + 1)
      .setValue(new Date(Date.now() - 49 * 60 * 60 * 1000));
    clean.getRange(rowNumber, map.Response_Status + 1).setValue("");

    const count = checkSlaBreaches();

    Logger.log("Test escalation count: " + count);

    if (count === 1) {
      Logger.log("SLA test passed.");
    } else {
      Logger.log("SLA test result requires review.");
    }

  } finally {
    clean.getRange(rowNumber, map.Outreach_Status + 1).setValue(original.status);
    clean.getRange(rowNumber, map.Dispatched_At + 1).setValue(original.dispatched);
    clean.getRange(rowNumber, map.Response_Status + 1).setValue(original.response);

    // Remove only the test escalation for this lead if it did not exist before.
    const last = escalationSheet.getLastRow();

    if (last > 1) {
      const values = escalationSheet.getRange(2, 1, last - 1, 1).getValues();

      for (let i = values.length - 1; i >= 0; i--) {
        const id = String(values[i][0]);

        if (id === "LEAD-001" && !oldIds.has(id)) {
          escalationSheet.deleteRow(i + 2);
        }
      }
    }

    Logger.log("Original test data restored.");
  }
}


/* ============================================================
   11. DISPATCH TEST
   ============================================================ */

function w2TestDispatchDryRun() {
  if (!w2IsDryRun()) {
    throw new Error("Test stopped: DRY_RUN must be true.");
  }

  Logger.log("Starting dry-run dispatch test.");

  dispatchOutreach();

  Logger.log("Dry-run dispatch test completed.");
  Logger.log("No real emails were sent.");
}


/* ============================================================
   12. CONFIGURATION CHECK
   ============================================================ */

function w2CheckConfiguration() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const required = [
    W2_CONFIG.CLEAN_SHEET,
    W2_CONFIG.TEMPLATE_SHEET,
    W2_CONFIG.QUEUE_SHEET,
    W2_CONFIG.ESCALATION_SHEET
  ];

  required.forEach(name => {
    Logger.log(
      name + ": " + (ss.getSheetByName(name) ? "FOUND" : "MISSING")
    );
  });

  Logger.log("DRY_RUN: " + w2IsDryRun());
  Logger.log(
    "Webhook token configured: " +
    Boolean(PropertiesService.getScriptProperties().getProperty("WEBHOOK_TOKEN"))
  );
}


/* ============================================================
   13. HELPER FUNCTIONS
   ============================================================ */

function w2IsDryRun() {
  const value = PropertiesService
    .getScriptProperties()
    .getProperty("DRY_RUN");

  return value === null ? true : value.toLowerCase() === "true";
}


function w2GetOrCreateSheet(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);

  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  } else if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  }

  return sheet;
}


function w2BuildHeaderMap(headers) {
  const map = {};

  headers.forEach((header, index) => {
    map[String(header).trim()] = index;
  });

  return map;
}


function w2ValidateHeaders(map, required) {
  const missing = required.filter(header => map[header] === undefined);

  if (missing.length) {
    throw new Error("Missing required headers: " + missing.join(", "));
  }
}


function w2GetExistingQueueIds(queue) {
  const data = queue.getDataRange().getValues();
  const ids = new Set();

  if (data.length < 2) return ids;

  const map = w2BuildHeaderMap(data[0]);

  for (let r = 1; r < data.length; r++) {
    if (data[r][map.Lead_ID]) {
      ids.add(String(data[r][map.Lead_ID]));
    }
  }

  return ids;
}


function w2LoadTemplates() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(W2_CONFIG.TEMPLATE_SHEET);

  if (!sheet) throw new Error("Outreach_Pitch_Template not found.");

  const data = sheet.getDataRange().getValues();
  if (data.length < 2) throw new Error("No outreach templates found.");

  const map = w2BuildHeaderMap(data[0]);

  const required = [
    "Category", "Value proposition", "Suggested pitch", "Follow-up"
  ];

  w2ValidateHeaders(map, required);

  const templates = {};

  data.slice(1).forEach(row => {
    const category = String(row[map.Category] || "").trim();

    if (!category) return;

    templates[category] = {
      pitch: String(row[map["Suggested pitch"]] || ""),
      followup: String(row[map["Follow-up"]] || "")
    };
  });

  templates.DEFAULT = {
    pitch:
      "We would like to explore how our solutions could support {company}.",
    followup:
      "Please let us know if you would be available for a short discussion."
  };

  return templates;
}


function w2Log(
  functionName,
  total,
  eligible,
  processed,
  skipped,
  duration,
  status,
  details
) {
  const sheet = w2GetOrCreateSheet(
    W2_CONFIG.LOG_SHEET,
    W2_LOG_HEADERS
  );

  sheet.appendRow([
    new Date(),
    functionName,
    total,
    eligible,
    processed,
    skipped,
    duration,
    status,
    details
  ]);
}


function w2LogError(functionName, err) {
  w2Log(
    functionName,
    0,
    0,
    0,
    0,
    0,
    "ERROR",
    String(err.message || err)
  );
}


function w2DeleteTestEvent(eventId) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet()
    .getSheetByName(W2_CONFIG.WEBHOOK_EVENTS_SHEET);

  if (!sheet || sheet.getLastRow() < 2) return;

  const data = sheet.getRange(
    2, 1, sheet.getLastRow() - 1, 1
  ).getValues();

  for (let i = data.length - 1; i >= 0; i--) {
    if (String(data[i][0]) === eventId) {
      sheet.deleteRow(i + 2);
    }
  }
}
