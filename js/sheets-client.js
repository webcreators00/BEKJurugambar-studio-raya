/* ==========================================================================
   RUANG RAYA STUDIO — Google Sheets API Client (Full Sync: Bookings + Config + Photos)
   ========================================================================== */

window.RayaStudio = window.RayaStudio || {};

(function (RS) {
  const PASSCODE_SESSION_KEY = "ruang_raya_sheets_pass";

  function getScriptUrl() {
    return RS.SHEETS_CONFIG && RS.SHEETS_CONFIG.scriptUrl
      ? RS.SHEETS_CONFIG.scriptUrl.trim()
      : "";
  }

  function isConfigured() {
    const url = getScriptUrl();
    return Boolean(url && url.startsWith("https://script.google.com/"));
  }

  function getSavedPasscode() {
    try {
      return sessionStorage.getItem(PASSCODE_SESSION_KEY) || "";
    } catch (_) {
      return "";
    }
  }

  function setSavedPasscode(pass) {
    try {
      if (pass) sessionStorage.setItem(PASSCODE_SESSION_KEY, pass);
      else sessionStorage.removeItem(PASSCODE_SESSION_KEY);
    } catch (_) {
      // ignore
    }
  }

  async function callApi(payload) {
    const url = getScriptUrl();
    if (!url) throw new Error("Google Sheets URL is not configured.");

    // Use text/plain to avoid CORS preflight (OPTIONS) which Apps Script does not support
    const res = await fetch(url, {
      method: "POST",
      mode: "cors",
      redirect: "follow",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      throw new Error("Google Sheets server returned HTTP " + res.status);
    }

    const json = await res.json();
    if (!json || json.ok === false) {
      throw new Error((json && json.error) || "Google Sheets request failed.");
    }
    return json.data;
  }

  /* ==================== PUBLIC API ==================== */
  async function fetchPublicData() {
    return callApi({ action: "publicInit" });
  }

  async function fetchBookedSlots() {
    return callApi({ action: "getBookedSlots" });
  }

  async function createBooking(booking) {
    return callApi({ action: "createBooking", booking });
  }

  async function lookupBooking(query) {
    return callApi({ action: "lookupBooking", query: String(query || "").trim() });
  }

  /* ==================== ADMIN API ==================== */
  function buildConfigPayload(state) {
    const safeSettings = Object.assign({}, state.settings);
    delete safeSettings.adminPasscode;
    return {
      settings: safeSettings,
      designs: state.designs,
      packages: state.packages,
      addons: state.addons,
      blockedDates: state.blockedDates,
      faqs: state.faqs
    };
  }

  async function loginAdmin(passcode, defaultState) {
    const data = await callApi({
      action: "adminLogin",
      passcode,
      defaultConfig: defaultState ? buildConfigPayload(defaultState) : null
    });
    setSavedPasscode(passcode);
    return data;
  }

  async function fetchAdminData(defaultState) {
    const passcode = getSavedPasscode();
    if (!passcode) throw new Error("Not signed in.");
    return callApi({
      action: "adminInit",
      passcode,
      defaultConfig: defaultState ? buildConfigPayload(defaultState) : null
    });
  }

  async function adminCreateBooking(booking) {
    return callApi({
      action: "adminCreateBooking",
      passcode: getSavedPasscode(),
      booking
    });
  }

  async function adminUpdateBooking(booking) {
    return callApi({
      action: "adminUpdateBooking",
      passcode: getSavedPasscode(),
      booking
    });
  }

  async function adminDeleteBooking(bookingId) {
    return callApi({
      action: "adminDeleteBooking",
      passcode: getSavedPasscode(),
      bookingId
    });
  }

  async function saveStudioConfig(state, newPasscode) {
    const res = await callApi({
      action: "adminSaveConfig",
      passcode: getSavedPasscode(),
      config: buildConfigPayload(state),
      newPasscode: newPasscode || ""
    });
    if (newPasscode && newPasscode.trim().length >= 4) {
      setSavedPasscode(newPasscode.trim());
    }
    return res;
  }

  async function uploadDesignImage(file, designId) {
    const dataUrl = await RS.storage.compressImageFile(file, 1400, 0.84);
    const data = await callApi({
      action: "adminUploadImage",
      passcode: getSavedPasscode(),
      base64Data: dataUrl,
      designId,
      fileName: `${designId}-${Date.now()}.jpg`
    });
    if (!data || !data.url) {
      throw new Error("Could not get image URL from Google Drive.");
    }
    return data.url;
  }

  function signOutAdmin() {
    setSavedPasscode("");
  }

  function isAdminAuthed() {
    return Boolean(getSavedPasscode());
  }

  RS.sheets = {
    isConfigured,
    isAdminAuthed,
    signOutAdmin,
    loginAdmin,
    fetchPublicData,
    fetchBookedSlots,
    createBooking,
    lookupBooking,
    fetchAdminData,
    adminCreateBooking,
    adminUpdateBooking,
    adminDeleteBooking,
    saveStudioConfig,
    uploadDesignImage
  };
})(window.RayaStudio);
