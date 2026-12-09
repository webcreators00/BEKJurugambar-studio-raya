/* ==========================================================================
   RUANG RAYA STUDIO — State Management, Persistence, Pricing & Availability
   ========================================================================== */

window.RayaStudio = window.RayaStudio || {};

(function (RS) {
  const STORAGE_KEY = "ruang_raya_studio_v1";

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function formatDateISO(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function addDays(baseDate, days) {
    const copy = new Date(baseDate.getTime());
    copy.setDate(copy.getDate() + days);
    return copy;
  }

  function formatTime12h(time24) {
    if (!time24) return "";
    const [hStr, mStr] = time24.split(":");
    let h = parseInt(hStr, 10);
    const suffix = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${h}:${mStr} ${suffix}`;
  }

  function formatDisplayDate(isoDate, lang) {
    if (!isoDate) return "—";
    const [y, m, d] = isoDate.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    const locale = lang === "bm" ? "ms-MY" : "en-MY";
    return dt.toLocaleDateString(locale, {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }

  function buildInitialState() {
    const state = deepClone(RS.DEFAULT_DATA);
    const today = new Date();
    const offsets = [2, 3, 5];

    state.bookings.forEach((b, idx) => {
      if (!b.date) {
        b.date = formatDateISO(addDays(today, offsets[idx] || idx + 2));
      }
      if (!b.createdAt) {
        b.createdAt = addDays(today, -(3 - idx)).toISOString();
      }
    });

    return state;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = buildInitialState();
        saveState(fresh);
        return fresh;
      }
      const parsed = JSON.parse(raw);
      // Merge defaults gently so newly added keys remain present
      const fallback = buildInitialState();
      return {
        settings: Object.assign({}, fallback.settings, parsed.settings || {}),
        designs: Array.isArray(parsed.designs) && parsed.designs.length ? parsed.designs : fallback.designs,
        packages: Array.isArray(parsed.packages) && parsed.packages.length ? parsed.packages : fallback.packages,
        addons: Array.isArray(parsed.addons) ? parsed.addons : fallback.addons,
        blockedDates: Array.isArray(parsed.blockedDates) ? parsed.blockedDates : [],
        bookings: Array.isArray(parsed.bookings) ? parsed.bookings : fallback.bookings,
        faqs: Array.isArray(parsed.faqs) && parsed.faqs.length ? parsed.faqs : fallback.faqs
      };
    } catch (err) {
      console.warn("Could not read localStorage, using in-memory defaults.", err);
      return buildInitialState();
    }
  }

  function saveState(state) {
    RS.state = state;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      console.error("Failed to save state (storage quota may be exceeded):", err);
      return false;
    }
  }

  function resetState() {
    const fresh = buildInitialState();
    saveState(fresh);
    return fresh;
  }

  function generateBookingId() {
    const year = new Date().getFullYear();
    const random = Math.floor(1000 + Math.random() * 9000);
    return `RAYA-${year}-${random}`;
  }

  function getDesignById(id) {
    if (id === "both") {
      return {
        id: "both",
        code: "SET 01 + 02",
        name: "Both Studio Designs",
        subtitle: "Seri Klasik & Nusa Minimal"
      };
    }
    return RS.state.designs.find((d) => d.id === id) || RS.state.designs[0];
  }

  function getPackageById(id) {
    return RS.state.packages.find((p) => p.id === id) || RS.state.packages[0];
  }

  function calculatePricing({ designId, packageId, pax, addonIds }) {
    const settings = RS.state.settings;
    const pkg = getPackageById(packageId);
    const basePrice = pkg ? Number(pkg.price) || 0 : 0;
    const includedPax = pkg ? Number(pkg.maxPax) || settings.includedPaxDefault : settings.includedPaxDefault;
    const extraPaxCount = Math.max(0, (Number(pax) || 1) - includedPax);
    const extraPaxTotal = extraPaxCount * (Number(settings.extraPaxFee) || 0);

    const selectedAddons = Array.isArray(addonIds) ? addonIds : [];
    let addonsTotal = 0;

    // Grand package already includes both sets — avoid double charging "addon-both-sets"
    const packageIncludesBoth = pkg && pkg.id === "pkg-grand";

    selectedAddons.forEach((aid) => {
      if (aid === "addon-both-sets" && packageIncludesBoth) return;
      const found = RS.state.addons.find((a) => a.id === aid);
      if (found) addonsTotal += Number(found.price) || 0;
    });

    // If user picked "both" directly on a non-grand package without toggling addon-both-sets
    let bothSetsFee = 0;
    if (designId === "both" && !packageIncludesBoth && !selectedAddons.includes("addon-both-sets")) {
      const bothAddon = RS.state.addons.find((a) => a.id === "addon-both-sets");
      bothSetsFee = bothAddon ? Number(bothAddon.price) || 60 : 60;
    }

    let designSurcharge = 0;
    if (designId !== "both") {
      const design = RS.state.designs.find((d) => d.id === designId);
      if (design && design.surcharge) designSurcharge = Number(design.surcharge) || 0;
    }

    const total = basePrice + extraPaxTotal + addonsTotal + bothSetsFee + designSurcharge;
    const depositPercent = Number(settings.depositPercent) || 50;
    const deposit = Math.round((total * depositPercent) / 100);

    return {
      basePrice,
      includedPax,
      extraPaxCount,
      extraPaxTotal,
      addonsTotal,
      bothSetsFee,
      designSurcharge,
      total,
      deposit,
      depositPercent
    };
  }

  function isDateBlocked(isoDate) {
    return RS.state.blockedDates.includes(isoDate);
  }

  function isDateInBookingWindow(isoDate) {
    if (!isoDate || isoDate.length < 7) return false;
    const ym = isoDate.slice(0, 7);
    const startM = String(RS.state.settings.bookingStartMonth || "").trim();
    const endM = String(RS.state.settings.bookingEndMonth || "").trim();
    if (startM && ym < startM) return false;
    if (endM && ym > endM) return false;
    return true;
  }

  function formatMonthLabel(ym, lang) {
    if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return "";
    const [y, m] = ym.split("-").map(Number);
    const dt = new Date(y, m - 1, 1);
    const locale = lang === "bm" ? "ms-MY" : "en-MY";
    return dt.toLocaleDateString(locale, { month: "long", year: "numeric" });
  }

  function getBookingWindowLabel(lang) {
    const startM = String(RS.state.settings.bookingStartMonth || "").trim();
    const endM = String(RS.state.settings.bookingEndMonth || "").trim();
    if (!startM && !endM) return "";
    if (startM && endM) {
      if (startM === endM) return formatMonthLabel(startM, lang);
      return `${formatMonthLabel(startM, lang)} – ${formatMonthLabel(endM, lang)}`;
    }
    if (startM) return (lang === "bm" ? "Bermula " : "From ") + formatMonthLabel(startM, lang);
    return (lang === "bm" ? "Sehingga " : "Until ") + formatMonthLabel(endM, lang);
  }

  function isSlotTaken(isoDate, timeSlot, designId, excludeBookingId) {
    if (!isoDate || !timeSlot) return false;

    // When connected to Google Sheets as a public visitor, check privacy-safe bookedSlots list
    if (RS.sheets && RS.sheets.isConfigured() && Array.isArray(RS.state.bookedSlots) && !RS.state.adminLoaded) {
      return RS.state.bookedSlots.some((s) => {
        if (s.date !== isoDate || s.timeSlot !== timeSlot) return false;
        return s.designId === designId || s.designId === "both" || designId === "both";
      });
    }

    return RS.state.bookings.some((b) => {
      if (b.id === excludeBookingId) return false;
      if (b.status === "Cancelled") return false;
      if (b.date !== isoDate || b.timeSlot !== timeSlot) return false;
      // Conflict if same design, or either booking reserves "both" sets
      return b.designId === designId || b.designId === "both" || designId === "both";
    });
  }

  function applyCloudConfig(configObj) {
    if (!configObj) return;
    if (configObj.settings && typeof configObj.settings === "object") {
      RS.state.settings = Object.assign({}, RS.state.settings, configObj.settings);
    }
    if (Array.isArray(configObj.designs) && configObj.designs.length) {
      RS.state.designs = configObj.designs;
    }
    if (Array.isArray(configObj.packages) && configObj.packages.length) {
      RS.state.packages = configObj.packages;
    }
    if (Array.isArray(configObj.addons)) {
      RS.state.addons = configObj.addons;
    }
    if (Array.isArray(configObj.blockedDates)) {
      RS.state.blockedDates = configObj.blockedDates;
    }
    if (Array.isArray(configObj.faqs) && configObj.faqs.length) {
      RS.state.faqs = configObj.faqs;
    }
  }

  async function syncFromCloud() {
    if (!RS.sheets || !RS.sheets.isConfigured()) return false;
    const data = await RS.sheets.fetchPublicData();
    if (!data) return false;
    applyCloudConfig(data.config);
    RS.state.bookedSlots = data.bookedSlots || [];
    return true;
  }

  async function syncAdminFromCloud() {
    if (!RS.sheets || !RS.sheets.isConfigured()) return false;
    const data = await RS.sheets.fetchAdminData(RS.state);
    if (!data) return false;
    applyCloudConfig(data.config);
    RS.state.bookings = data.bookings || [];
    RS.state.bookedSlots = RS.state.bookings
      .filter((b) => b.status !== "Cancelled")
      .map((b) => ({ date: b.date, timeSlot: b.timeSlot, designId: b.designId }));
    RS.state.adminLoaded = true;
    return true;
  }

  async function persistConfig(newPasscode) {
    if (RS.sheets && RS.sheets.isConfigured()) {
      await RS.sheets.saveStudioConfig(RS.state, newPasscode);
      return true;
    }
    return saveState(RS.state);
  }

  function getAvailableSlotsForDate(isoDate, designId, excludeBookingId) {
    if (!isDateInBookingWindow(isoDate) || isDateBlocked(isoDate)) return [];
    const now = new Date();
    const todayIso = formatDateISO(now);
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    return RS.state.settings.timeSlots.map((slot) => {
      const [h, m] = slot.split(":").map(Number);
      const slotMinutes = h * 60 + m;
      const isPast = isoDate === todayIso && slotMinutes <= currentMinutes + 30;
      const taken = isSlotTaken(isoDate, slot, designId, excludeBookingId);
      return {
        slot,
        available: !isPast && !taken,
        reason: isPast ? "past" : taken ? "booked" : "open"
      };
    });
  }

  function getDateAvailabilityStatus(isoDate, designId) {
    const todayIso = formatDateISO(new Date());
    if (isoDate < todayIso) return "past";
    if (!isDateInBookingWindow(isoDate)) return "outside";
    if (isDateBlocked(isoDate)) return "blocked";
    const slots = getAvailableSlotsForDate(isoDate, designId);
    const openCount = slots.filter((s) => s.available).length;
    if (openCount === 0) return "full";
    if (openCount <= 3) return "limited";
    return "open";
  }

  function sanitizePhone(raw) {
    let digits = String(raw || "").replace(/[^0-9]/g, "");
    if (digits.startsWith("0")) {
      digits = "60" + digits.slice(1);
    }
    return digits;
  }

  function buildWhatsAppUrl(phoneNumber, message) {
    const cleanPhone = sanitizePhone(phoneNumber || RS.state.settings.whatsappNumber);
    const encoded = encodeURIComponent(message || "");
    return `https://wa.me/${cleanPhone}?text=${encoded}`;
  }

  function buildBookingWhatsAppMessage(booking) {
    const s = RS.state.settings;
    const design = getDesignById(booking.designId);
    const pkg = getPackageById(booking.packageId);
    const addonNames = (booking.addons || [])
      .map((id) => {
        const a = RS.state.addons.find((x) => x.id === id);
        return a ? a.name : null;
      })
      .filter(Boolean);

    const lines = [
      `Salam ${s.studioName}! I would like to confirm my Raya studio booking:`,
      ``,
      `*Booking Ref:* ${booking.id}`,
      `*Name:* ${booking.customerName}`,
      `*Phone:* ${booking.phone}`,
      `*Studio Design:* ${design.name} (${design.code})`,
      `*Package:* ${pkg.name} (${pkg.duration})`,
      `*Date:* ${formatDisplayDate(booking.date, "en")}`,
      `*Time:* ${formatTime12h(booking.timeSlot)}`,
      `*Pax:* ${booking.pax} person(s)`,
      addonNames.length ? `*Add-ons:* ${addonNames.join(", ")}` : null,
      booking.notes ? `*Notes:* ${booking.notes}` : null,
      ``,
      `*Total:* ${s.currency}${booking.totalPrice}`,
      `*Booking Deposit (${s.depositPercent}%):* ${s.currency}${booking.depositAmount}`,
      ``,
      `Please share payment details to lock my slot. Thank you!`
    ].filter((l) => l !== null);

    return lines.join("\n");
  }

  function buildAdminCustomerWhatsAppMessage(booking) {
    const s = RS.state.settings;
    const design = getDesignById(booking.designId);
    const pkg = getPackageById(booking.packageId);
    const lines = [
      `Salam ${booking.customerName}, thank you for booking with *${s.studioName}*!`,
      ``,
      `Here is your booking update:`,
      `*Ref:* ${booking.id}`,
      `*Status:* ${booking.status}`,
      `*Studio Set:* ${design.name}`,
      `*Package:* ${pkg.name}`,
      `*Date & Time:* ${formatDisplayDate(booking.date, "en")} at ${formatTime12h(booking.timeSlot)}`,
      `*Total:* ${s.currency}${booking.totalPrice} (${booking.paymentStatus})`,
      ``,
      `Studio Address: ${s.address}`,
      `See you soon!`
    ];
    return lines.join("\n");
  }

  function compressImageFile(file, maxWidth, quality) {
    const targetMax = maxWidth || 1200;
    const targetQuality = quality || 0.82;
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Unable to read image file."));
      reader.onload = (e) => {
        const img = new Image();
        img.onerror = () => reject(new Error("Invalid image file."));
        img.onload = () => {
          let { width, height } = img;
          if (width > targetMax) {
            height = Math.round((height * targetMax) / width);
            width = targetMax;
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL("image/jpeg", targetQuality);
          resolve(dataUrl);
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function exportBookingsCSV() {
    const headers = [
      "Booking Ref",
      "Customer Name",
      "Phone",
      "Email",
      "Studio Design",
      "Package",
      "Date",
      "Time",
      "Pax",
      "Add-ons",
      "Total (RM)",
      "Deposit (RM)",
      "Payment Status",
      "Booking Status",
      "Notes",
      "Created At"
    ];

    const escapeCsv = (val) => {
      const str = String(val == null ? "" : val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = RS.state.bookings.map((b) => {
      const design = getDesignById(b.designId);
      const pkg = getPackageById(b.packageId);
      const addonsText = (b.addons || [])
        .map((id) => {
          const found = RS.state.addons.find((a) => a.id === id);
          return found ? found.name : id;
        })
        .join("; ");

      return [
        b.id,
        b.customerName,
        b.phone,
        b.email || "",
        design ? design.name : b.designId,
        pkg ? pkg.name : b.packageId,
        b.date,
        b.timeSlot,
        b.pax,
        addonsText,
        b.totalPrice,
        b.depositAmount,
        b.paymentStatus,
        b.status,
        b.notes || "",
        b.createdAt || ""
      ]
        .map(escapeCsv)
        .join(",");
    });

    const csv = [headers.map(escapeCsv).join(","), ...rows].join("\n");
    downloadBlob(csv, `raya-studio-bookings-${formatDateISO(new Date())}.csv`, "text/csv;charset=utf-8;");
  }

  function exportFullBackupJSON() {
    const json = JSON.stringify(RS.state, null, 2);
    downloadBlob(json, `ruang-raya-backup-${formatDateISO(new Date())}.json`, "application/json");
  }

  function downloadBlob(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Expose API
  RS.state = loadState();
  RS.storage = {
    loadState,
    saveState,
    resetState,
    generateBookingId,
    getDesignById,
    getPackageById,
    calculatePricing,
    isDateBlocked,
    isDateInBookingWindow,
    formatMonthLabel,
    getBookingWindowLabel,
    isSlotTaken,
    getAvailableSlotsForDate,
    getDateAvailabilityStatus,
    formatDateISO,
    formatDisplayDate,
    formatTime12h,
    sanitizePhone,
    buildWhatsAppUrl,
    buildBookingWhatsAppMessage,
    buildAdminCustomerWhatsAppMessage,
    compressImageFile,
    exportBookingsCSV,
    exportFullBackupJSON,
    applyCloudConfig,
    syncFromCloud,
    syncAdminFromCloud,
    persistConfig
  };
})(window.RayaStudio);
