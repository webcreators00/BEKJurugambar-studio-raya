/**
 * ============================================================================
 * RUANG RAYA STUDIO — Google Sheets Backend (Full Sync: Bookings + Config + Photos)
 * ============================================================================
 * Setup (3 minutes):
 * 1. Open Google Sheets (https://sheets.new) and create a blank spreadsheet.
 * 2. Click Extensions -> Apps Script.
 * 3. Delete any default code in Code.gs and paste this entire file.
 * 4. Click Save, then click Deploy -> New deployment -> Web app:
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 5. Authorize permissions when prompted, copy the Web App URL (ends in /exec),
 *    and paste it into `js/sheets-config.js` on your website!
 * ============================================================================
 */

var BOOKINGS_SHEET_NAME = "Bookings";
var CONFIG_SHEET_NAME = "StudioConfig";
var DRIVE_FOLDER_NAME = "Ruang Raya Studio Photos";
var DEFAULT_ADMIN_PASSCODE = "raya2026";

var BOOKING_HEADERS = [
  "Booking Ref",
  "Customer Name",
  "Phone",
  "Email",
  "Studio Design",
  "Package",
  "Date",
  "Time Slot",
  "Pax",
  "Add-ons",
  "Notes",
  "Total",
  "Deposit",
  "Payment Status",
  "Status",
  "Created At"
];

/* ==================== HTTP ENTRY POINTS ==================== */

function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : "health";
    if (action === "publicInit") {
      return jsonResponse({ ok: true, data: handlePublicInit() });
    }
    return jsonResponse({
      ok: true,
      status: "Ruang Raya Studio Google Sheets API is live!",
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || String(err) });
  }
}

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    var body = JSON.parse(raw);
    var action = body.action || "";

    if (action === "publicInit") {
      return jsonResponse({ ok: true, data: handlePublicInit() });
    }
    if (action === "getBookedSlots") {
      return jsonResponse({ ok: true, data: getBookedSlots() });
    }
    if (action === "createBooking") {
      return jsonResponse({ ok: true, data: handlePublicCreateBooking(body.booking) });
    }
    if (action === "lookupBooking") {
      return jsonResponse({ ok: true, data: handleLookupBooking(body.query) });
    }

    // All admin actions below require valid passcode
    verifyAdminPasscode(body.passcode);

    if (action === "adminLogin" || action === "adminInit") {
      return jsonResponse({ ok: true, data: handleAdminInit(body.defaultConfig) });
    }
    if (action === "adminCreateBooking") {
      return jsonResponse({ ok: true, data: handleAdminCreateBooking(body.booking) });
    }
    if (action === "adminUpdateBooking") {
      return jsonResponse({ ok: true, data: handleAdminUpdateBooking(body.booking) });
    }
    if (action === "adminDeleteBooking") {
      return jsonResponse({ ok: true, data: handleAdminDeleteBooking(body.bookingId) });
    }
    if (action === "adminSaveConfig") {
      return jsonResponse({ ok: true, data: handleAdminSaveConfig(body.config, body.newPasscode) });
    }
    if (action === "adminUploadImage") {
      return jsonResponse({ ok: true, data: handleAdminUploadImage(body.base64Data, body.designId, body.fileName) });
    }

    return jsonResponse({ ok: false, error: "Unknown action: " + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || String(err) });
  }
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/* ==================== PASSCODE AUTH ==================== */

function getStoredPasscode() {
  var props = PropertiesService.getScriptProperties();
  return props.getProperty("ADMIN_PASSCODE") || DEFAULT_ADMIN_PASSCODE;
}

function verifyAdminPasscode(provided) {
  var expected = getStoredPasscode();
  if (!provided || String(provided).trim() !== String(expected).trim()) {
    throw new Error("Invalid admin passcode.");
  }
}

/* ==================== SHEET INITIALIZATION ==================== */

function getOrCreateBookingsSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(BOOKINGS_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(BOOKINGS_SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(BOOKING_HEADERS);
    var headerRange = sheet.getRange(1, 1, 1, BOOKING_HEADERS.length);
    headerRange.setFontWeight("bold");
    headerRange.setBackground("#1C2E26");
    headerRange.setFontColor("#FFFFFF");
    sheet.setFrozenRows(1);
    sheet.getRange("C:C").setNumberFormat("@");
    sheet.getRange("G:H").setNumberFormat("@");
  }
  return sheet;
}

function getOrCreateConfigSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(CONFIG_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG_SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Key", "Value (JSON)", "Updated At"]);
    var headerRange = sheet.getRange(1, 1, 1, 3);
    headerRange.setFontWeight("bold");
    headerRange.setBackground("#1C2E26");
    headerRange.setFontColor("#FFFFFF");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/* ==================== CONFIG READ / WRITE ==================== */

function readConfigFromSheet() {
  var sheet = getOrCreateConfigSheet();
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;

  var rows = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  var cfg = {};
  var hasAny = false;

  for (var i = 0; i < rows.length; i++) {
    var key = String(rows[i][0] || "").trim();
    var rawVal = rows[i][1];
    if (!key || rawVal === "" || rawVal === null) continue;
    try {
      cfg[key] = JSON.parse(rawVal);
      hasAny = true;
    } catch (_) {
      cfg[key] = rawVal;
    }
  }

  if (cfg.settings && cfg.settings.adminPasscode) {
    delete cfg.settings.adminPasscode;
  }

  return hasAny ? cfg : null;
}

function writeConfigToSheet(configObj) {
  var sheet = getOrCreateConfigSheet();
  var nowIso = new Date().toISOString();

  var safeSettings = configObj.settings ? JSON.parse(JSON.stringify(configObj.settings)) : {};
  delete safeSettings.adminPasscode;

  var entries = [
    ["settings", JSON.stringify(safeSettings), nowIso],
    ["designs", JSON.stringify(configObj.designs || []), nowIso],
    ["packages", JSON.stringify(configObj.packages || []), nowIso],
    ["addons", JSON.stringify(configObj.addons || []), nowIso],
    ["blockedDates", JSON.stringify(configObj.blockedDates || []), nowIso],
    ["faqs", JSON.stringify(configObj.faqs || []), nowIso]
  ];

  var lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, 3).clearContent();
  }
  sheet.getRange(2, 1, entries.length, 3).setValues(entries);
}

/* ==================== BOOKING ROW HELPERS ==================== */

function normalizeCellDate(val) {
  if (!val) return "";
  if (Object.prototype.toString.call(val) === "[object Date]" && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  return String(val).trim();
}

function normalizeCellTime(val) {
  if (!val) return "";
  if (Object.prototype.toString.call(val) === "[object Date]" && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), "HH:mm");
  }
  return String(val).trim();
}

function rowToBooking(row) {
  var addons = [];
  if (row[9]) {
    try {
      var parsed = JSON.parse(row[9]);
      if (Array.isArray(parsed)) addons = parsed;
    } catch (_) {
      addons = String(row[9]).split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    }
  }

  return {
    id: String(row[0] || "").trim(),
    customerName: String(row[1] || "").trim(),
    phone: String(row[2] || "").trim(),
    email: String(row[3] || "").trim(),
    designId: String(row[4] || "").trim(),
    packageId: String(row[5] || "").trim(),
    date: normalizeCellDate(row[6]),
    timeSlot: normalizeCellTime(row[7]),
    pax: Number(row[8]) || 1,
    addons: addons,
    notes: String(row[10] || ""),
    totalPrice: Number(row[11]) || 0,
    depositAmount: Number(row[12]) || 0,
    paymentStatus: String(row[13] || "Unpaid"),
    status: String(row[14] || "Pending"),
    createdAt: row[15] ? String(row[15]) : ""
  };
}

function bookingToRow(b) {
  return [
    String(b.id || ""),
    String(b.customerName || ""),
    "'" + String(b.phone || "").replace(/^'/, ""),
    String(b.email || ""),
    String(b.designId || ""),
    String(b.packageId || ""),
    "'" + String(b.date || "").replace(/^'/, ""),
    "'" + String(b.timeSlot || "").replace(/^'/, ""),
    Number(b.pax) || 1,
    JSON.stringify(Array.isArray(b.addons) ? b.addons : []),
    String(b.notes || ""),
    Number(b.totalPrice) || 0,
    Number(b.depositAmount) || 0,
    String(b.paymentStatus || "Unpaid"),
    String(b.status || "Pending"),
    String(b.createdAt || new Date().toISOString())
  ];
}

function getAllBookings() {
  var sheet = getOrCreateBookingsSheet();
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  var rows = sheet.getRange(2, 1, lastRow - 1, BOOKING_HEADERS.length).getValues();
  var list = [];
  for (var i = 0; i < rows.length; i++) {
    if (!rows[i][0]) continue;
    list.push(rowToBooking(rows[i]));
  }
  list.reverse();
  return list;
}

function getBookedSlots() {
  var all = getAllBookings();
  var slots = [];
  for (var i = 0; i < all.length; i++) {
    if (all[i].status === "Cancelled") continue;
    slots.push({
      date: all[i].date,
      timeSlot: all[i].timeSlot,
      designId: all[i].designId
    });
  }
  return slots;
}

function hasSlotConflict(date, timeSlot, designId, excludeId) {
  var all = getAllBookings();
  for (var i = 0; i < all.length; i++) {
    var b = all[i];
    if (excludeId && b.id === excludeId) continue;
    if (b.status === "Cancelled") continue;
    if (b.date !== date || b.timeSlot !== timeSlot) continue;
    if (b.designId === designId || b.designId === "both" || designId === "both") {
      return true;
    }
  }
  return false;
}

/* ==================== ACTION HANDLERS ==================== */

function handlePublicInit() {
  return {
    config: readConfigFromSheet(),
    bookedSlots: getBookedSlots()
  };
}

function handlePublicCreateBooking(booking) {
  if (!booking || !booking.id || !booking.customerName || !booking.phone || !booking.date || !booking.timeSlot) {
    throw new Error("Missing required booking fields.");
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (hasSlotConflict(booking.date, booking.timeSlot, booking.designId, null)) {
      throw new Error("This time slot was just reserved. Please select another slot.");
    }

    booking.status = "Pending";
    booking.paymentStatus = "Unpaid";
    booking.createdAt = booking.createdAt || new Date().toISOString();

    var sheet = getOrCreateBookingsSheet();
    sheet.appendRow(bookingToRow(booking));
    return booking;
  } finally {
    lock.releaseLock();
  }
}

function handleLookupBooking(query) {
  var clean = String(query || "").trim().toLowerCase();
  var digits = clean.replace(/[^0-9]/g, "");
  if (clean.length < 4) return [];

  var all = getAllBookings();
  var matches = [];

  for (var i = 0; i < all.length; i++) {
    var b = all[i];
    var idMatch = b.id.toLowerCase() === clean;
    var bDigits = String(b.phone || "").replace(/[^0-9]/g, "");
    var phoneMatch = digits.length >= 8 && bDigits.slice(-digits.length) === digits;
    if (idMatch || phoneMatch) {
      matches.push(b);
      if (matches.length >= 10) break;
    }
  }
  return matches;
}

function handleAdminInit(defaultConfig) {
  var cfg = readConfigFromSheet();
  if (!cfg && defaultConfig) {
    writeConfigToSheet(defaultConfig);
    cfg = readConfigFromSheet();
  }
  return {
    config: cfg,
    bookings: getAllBookings()
  };
}

function handleAdminCreateBooking(booking) {
  if (!booking || !booking.id || !booking.customerName) {
    throw new Error("Missing booking details.");
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    booking.createdAt = booking.createdAt || new Date().toISOString();
    var sheet = getOrCreateBookingsSheet();
    sheet.appendRow(bookingToRow(booking));
    return booking;
  } finally {
    lock.releaseLock();
  }
}

function handleAdminUpdateBooking(booking) {
  if (!booking || !booking.id) {
    throw new Error("Missing booking ID.");
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = getOrCreateBookingsSheet();
    var lastRow = sheet.getLastRow();
    if (lastRow < 2) throw new Error("Booking not found.");

    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]).trim() === String(booking.id).trim()) {
        var rowIndex = i + 2;
        sheet.getRange(rowIndex, 1, 1, BOOKING_HEADERS.length).setValues([bookingToRow(booking)]);
        return booking;
      }
    }
    throw new Error("Booking " + booking.id + " not found in sheet.");
  } finally {
    lock.releaseLock();
  }
}

function handleAdminDeleteBooking(bookingId) {
  if (!bookingId) throw new Error("Missing booking ID.");
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = getOrCreateBookingsSheet();
    var lastRow = sheet.getLastRow();
    if (lastRow < 2) return { deleted: false };

    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]).trim() === String(bookingId).trim()) {
        sheet.deleteRow(i + 2);
        return { deleted: true, id: bookingId };
      }
    }
    return { deleted: false };
  } finally {
    lock.releaseLock();
  }
}

function handleAdminSaveConfig(configObj, newPasscode) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (configObj) {
      writeConfigToSheet(configObj);
    }
    if (newPasscode && String(newPasscode).trim().length >= 4) {
      PropertiesService.getScriptProperties().setProperty("ADMIN_PASSCODE", String(newPasscode).trim());
    }
    return { saved: true };
  } finally {
    lock.releaseLock();
  }
}

function handleAdminUploadImage(base64Data, designId, fileName) {
  if (!base64Data) throw new Error("No image data provided.");

  var cleanBase64 = String(base64Data).replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "");
  var bytes = Utilities.base64Decode(cleanBase64);
  var safeName = (designId || "studio") + "-" + Date.now() + ".jpg";
  var blob = Utilities.newBlob(bytes, "image/jpeg", fileName || safeName);

  var folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(DRIVE_FOLDER_NAME);

  var file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  var fileId = file.getId();
  var publicUrl = "https://lh3.googleusercontent.com/d/" + fileId + "=w1600";
  return { url: publicUrl, fileId: fileId };
}
