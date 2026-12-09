/* ==========================================================================
   RUANG RAYA STUDIO — Public Website UI, Booking Flow & WhatsApp Integration
   ========================================================================== */

window.RayaStudio = window.RayaStudio || {};

(function (RS) {
  let currentLang = "en";

  const bookingDraft = {
    designId: "design-1",
    packageId: "pkg-family",
    date: "",
    timeSlot: "",
    pax: 4,
    addons: []
  };

  let calendarViewYear = new Date().getFullYear();
  let calendarViewMonth = new Date().getMonth();

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function t(key) {
    const dict = RS.TRANSLATIONS[currentLang] || RS.TRANSLATIONS.en;
    return dict[key] || RS.TRANSLATIONS.en[key] || key;
  }

  function showToast(message) {
    const stack = document.getElementById("toastStack");
    if (!stack) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.25s ease";
      setTimeout(() => el.remove(), 260);
    }, 3000);
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) {
      el.hidden = false;
      document.body.style.overflow = "hidden";
    }
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) {
      el.hidden = true;
      // Only restore scrolling if no other modal/overlay is open
      const anyOpen = document.querySelector(".modal-backdrop:not([hidden]), .admin-overlay:not([hidden])");
      if (!anyOpen) document.body.style.overflow = "";
    }
  }

  /* ==================== ARCHITECTURAL PLACEHOLDER SVG ==================== */
  function renderPlaceholderSvg(design) {
    const style = design.placeholderStyle || (design.id === "design-2" ? "loft" : "arch");
    if (style === "loft") {
      return `
        <svg viewBox="0 0 640 440" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="640" height="440" fill="#E6EAE3"/>
          <!-- Sheer linen drapery folds -->
          <path d="M0 0H210V440H0V0Z" fill="#DCE2D8"/>
          <path d="M36 0V440M78 0V440M124 0V440M168 0V440" stroke="#CFD7CA" stroke-width="2"/>
          <!-- Soft sunlit window beam -->
          <polygon points="240,0 590,0 480,440 160,440" fill="#FAF8F2" opacity="0.58"/>
          <!-- Minimalist framed art wall line -->
          <rect x="275" y="76" width="160" height="200" rx="4" stroke="#B89356" stroke-width="1.4" opacity="0.65"/>
          <circle cx="355" cy="176" r="38" fill="#EFE8D9"/>
          <path d="M355 128V224" stroke="#B89356" stroke-width="1" opacity="0.6"/>
          <!-- Sculptural stone plinth -->
          <rect x="444" y="252" width="84" height="148" rx="4" fill="#D5D2C8"/>
          <rect x="444" y="252" width="84" height="14" rx="2" fill="#E6E3DA"/>
          <!-- Ceramic vessel & dried palm -->
          <ellipse cx="486" cy="232" rx="18" ry="22" fill="#B9A68B"/>
          <path d="M486 210C486 172 470 150 456 138" stroke="#4D5C52" stroke-width="1.6" stroke-linecap="round"/>
          <path d="M486 210C492 178 508 158 522 148" stroke="#4D5C52" stroke-width="1.4" stroke-linecap="round"/>
          <!-- Floor line -->
          <line x1="40" y1="400" x2="600" y2="400" stroke="#1C2E26" stroke-opacity="0.14" stroke-width="1.5"/>
        </svg>
      `;
    }
    return `
      <svg viewBox="0 0 640 440" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="640" height="440" fill="#EFE7DA"/>
        <!-- Heritage arch niche -->
        <path d="M168 400V188C168 104.053 236.053 36 320 36C403.947 36 472 104.053 472 188V400H168Z" fill="#E3D6C1"/>
        <path d="M196 400V192C196 123.517 251.517 68 320 68C388.483 68 444 123.517 444 192V400H196Z" fill="#FAF6EE"/>
        <!-- Soft morning light diagonal -->
        <polygon points="196,240 444,128 444,274 196,386" fill="#FFFFFF" opacity="0.45"/>
        <!-- Subtle geometric motif -->
        <path d="M320 112L340 132L320 152L300 132L320 112Z" stroke="#B89356" stroke-width="1.5"/>
        <!-- Teak bench -->
        <rect x="234" y="330" width="172" height="12" rx="6" fill="#7D6249"/>
        <rect x="256" y="342" width="10" height="58" rx="3" fill="#634C37"/>
        <rect x="374" y="342" width="10" height="58" rx="3" fill="#634C37"/>
        <!-- Rattan cushion -->
        <rect x="278" y="308" width="44" height="22" rx="8" fill="#D4C0A3"/>
        <!-- Side planter -->
        <path d="M498 400H534L542 350H490L498 400Z" fill="#C5B093"/>
        <path d="M516 350C516 310 502 288 486 276" stroke="#1C2E26" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M516 350C522 316 538 296 550 284" stroke="#1C2E26" stroke-width="1.5" stroke-linecap="round"/>
        <!-- Floor line -->
        <line x1="40" y1="400" x2="600" y2="400" stroke="#1C2E26" stroke-opacity="0.14" stroke-width="1.5"/>
      </svg>
    `;
  }

  function renderDesignMediaHtml(design, interactive) {
    const hasPhoto = Boolean(design.coverImage && design.coverImage.trim());
    const galleryCount = Array.isArray(design.gallery) ? design.gallery.filter(Boolean).length : 0;
    const totalPhotos = (hasPhoto ? 1 : 0) + galleryCount;

    if (hasPhoto) {
      return `
        <img src="${escapeHtml(design.coverImage)}" alt="${escapeHtml(design.name)} — ${escapeHtml(design.subtitle)}"
          onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
        <div class="design-placeholder" style="display:none;">
          ${renderPlaceholderSvg(design)}
          <div class="placeholder-caption">
            <span>${escapeHtml(t("photoPlaceholderNote"))}</span>
            <strong>${escapeHtml(design.code)}</strong>
          </div>
        </div>
        <span class="design-code-badge">${escapeHtml(design.code)}</span>
        <span class="design-photo-status">${totalPhotos} ${totalPhotos > 1 ? "Photos" : "Photo"}</span>
      `;
    }

    return `
      <div class="design-placeholder">
        ${renderPlaceholderSvg(design)}
        <div class="placeholder-caption">
          <span>${escapeHtml(t("photoPlaceholderNote"))}</span>
          <strong>${interactive ? "Add via Admin" : escapeHtml(design.code)}</strong>
        </div>
      </div>
      <span class="design-code-badge">${escapeHtml(design.code)}</span>
      <span class="design-photo-status">${escapeHtml(t("photoComingSoon"))}</span>
    `;
  }

  /* ==================== BIND SETTINGS & TRANSLATIONS ==================== */
  function applyBindings() {
    const s = RS.state.settings;
    document.title = `${s.studioName} — ${s.tagline}`;
    document.querySelectorAll("[data-bind]").forEach((el) => {
      const key = el.getAttribute("data-bind");
      if (s[key] != null) el.textContent = s[key];
    });
    const igLink = document.getElementById("contactIgLink");
    if (igLink) igLink.href = s.instagramUrl || "https://instagram.com";
    const yearEl = document.getElementById("footerYear");
    if (yearEl) yearEl.textContent = new Date().getFullYear();
  }

  function applyTranslations() {
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      el.textContent = t(key);
    });
    const langBtn = document.getElementById("langToggle");
    if (langBtn) {
      langBtn.textContent = currentLang === "en" ? "EN • BM" : "BM • EN";
    }
  }

  /* ==================== RENDER: 2 STUDIO DESIGNS ==================== */
  function renderDesigns() {
    const grid = document.getElementById("designsGrid");
    if (!grid) return;

    grid.innerHTML = RS.state.designs
      .map((d) => {
        const desc = currentLang === "bm" && d.descriptionBm ? d.descriptionBm : d.description;
        const swatches = (d.palette || [])
          .map((hex) => `<span style="background:${escapeHtml(hex)}" title="${escapeHtml(hex)}"></span>`)
          .join("");
        const tags = (d.vibeTags || [])
          .map((tag) => `<span class="tag-pill">${escapeHtml(tag)}</span>`)
          .join("");

        return `
          <article class="design-card">
            <div class="design-media" data-view-design="${escapeHtml(d.id)}" role="button" tabindex="0" aria-label="View ${escapeHtml(d.name)} details">
              ${renderDesignMediaHtml(d, true)}
            </div>
            <div class="design-body">
              <div class="design-header-row">
                <div>
                  <h3 class="design-title">${escapeHtml(d.name)}</h3>
                  <div class="design-subtitle">${escapeHtml(d.subtitle)}</div>
                </div>
                <div class="palette-dots" aria-label="Color palette">${swatches}</div>
              </div>
              <p class="design-desc">${escapeHtml(desc)}</p>
              <div class="design-specs">
                <div>
                  <span class="mini-label">Capacity</span>
                  <strong>${escapeHtml(d.capacity)}</strong>
                </div>
                <div>
                  <span class="mini-label">Space</span>
                  <strong>${escapeHtml(d.dimensions)}</strong>
                </div>
                <div>
                  <span class="mini-label">Lighting</span>
                  <strong>${escapeHtml(d.lighting)}</strong>
                </div>
              </div>
              <div class="tag-row">${tags}</div>
              <div class="design-actions">
                <button type="button" class="btn btn-primary" data-book-design="${escapeHtml(d.id)}">
                  ${escapeHtml(t("bookThisSet"))}
                </button>
                <button type="button" class="btn btn-outline" data-view-design="${escapeHtml(d.id)}">
                  ${escapeHtml(t("viewDetails"))}
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function openDesignModal(designId) {
    const d = RS.state.designs.find((x) => x.id === designId);
    if (!d) return;
    const container = document.getElementById("designModalContent");
    const desc = currentLang === "bm" && d.descriptionBm ? d.descriptionBm : d.description;
    const allPhotos = [d.coverImage, ...(d.gallery || [])].filter((src) => src && src.trim());

    const mediaBlock = allPhotos.length
      ? `
        <div class="design-media" style="border-radius:14px; margin-bottom:14px; cursor:default;">
          <img id="designLightboxMain" src="${escapeHtml(allPhotos[0])}" alt="${escapeHtml(d.name)}" />
          <span class="design-code-badge">${escapeHtml(d.code)}</span>
        </div>
        ${
          allPhotos.length > 1
            ? `<div class="gallery-thumbs" style="margin-bottom:18px;">
                ${allPhotos
                  .map(
                    (src, idx) => `
                  <button type="button" class="gallery-thumb" style="padding:0; cursor:pointer;" data-lightbox-src="${escapeHtml(src)}" aria-label="Photo ${idx + 1}">
                    <img src="${escapeHtml(src)}" alt="Angle ${idx + 1}" />
                  </button>
                `
                  )
                  .join("")}
              </div>`
            : ""
        }
      `
      : `
        <div class="design-media" style="border-radius:14px; margin-bottom:20px; cursor:default;">
          ${renderDesignMediaHtml(d, false)}
        </div>
      `;

    container.innerHTML = `
      ${mediaBlock}
      <span class="eyebrow">${escapeHtml(d.code)} — ${escapeHtml(d.subtitle)}</span>
      <h2 id="designModalTitle" class="modal-title">${escapeHtml(d.name)}</h2>
      <p class="modal-sub">${escapeHtml(desc)}</p>
      <div class="design-specs" style="margin-bottom:20px;">
        <div><span class="mini-label">Capacity</span><strong>${escapeHtml(d.capacity)}</strong></div>
        <div><span class="mini-label">Dimensions</span><strong>${escapeHtml(d.dimensions)}</strong></div>
        <div><span class="mini-label">Lighting</span><strong>${escapeHtml(d.lighting)}</strong></div>
      </div>
      <div class="modal-footer-actions" style="justify-content:space-between;">
        <button type="button" class="btn btn-whatsapp" data-wa-design="${escapeHtml(d.name)}">
          Ask About ${escapeHtml(d.name)}
        </button>
        <button type="button" class="btn btn-primary" data-modal-book-design="${escapeHtml(d.id)}">
          ${escapeHtml(t("bookThisSet"))} →
        </button>
      </div>
    `;

    openModal("designModal");
  }

  /* ==================== RENDER: PACKAGES ==================== */
  function renderPackages() {
    const grid = document.getElementById("packagesGrid");
    if (!grid) return;
    const currency = RS.state.settings.currency;

    grid.innerHTML = RS.state.packages
      .map((pkg) => {
        const displayName = currentLang === "bm" && pkg.nameBm ? pkg.nameBm : pkg.name;
        const feats = (pkg.features || []).map((f) => `<li>${escapeHtml(f)}</li>`).join("");
        return `
          <article class="package-card ${pkg.popular ? "popular" : ""}">
            ${pkg.popular ? `<span class="popular-ribbon">${escapeHtml(t("mostPopular"))}</span>` : ""}
            <h3 class="package-name">${escapeHtml(displayName)}</h3>
            <div class="package-meta">${escapeHtml(pkg.duration)} • Up to ${escapeHtml(pkg.maxPax)} pax</div>
            <div class="package-price">
              <span class="currency">${escapeHtml(currency)}</span>
              <span class="amount">${escapeHtml(pkg.price)}</span>
              <span class="unit">/ session</span>
            </div>
            <ul class="package-features">${feats}</ul>
            <button type="button" class="btn ${pkg.popular ? "btn-primary" : "btn-outline"} btn-block" data-select-pkg="${escapeHtml(pkg.id)}">
              ${escapeHtml(t("selectPackage"))}
            </button>
          </article>
        `;
      })
      .join("");
  }

  /* ==================== RENDER: FAQ ==================== */
  function renderFaqs() {
    const list = document.getElementById("faqList");
    if (!list) return;

    list.innerHTML = RS.state.faqs
      .map((item, i) => {
        const q = currentLang === "bm" && item.qBm ? item.qBm : item.q;
        const a = currentLang === "bm" && item.aBm ? item.aBm : item.a;
        return `
          <div class="faq-item ${i === 0 ? "open" : ""}">
            <button type="button" class="faq-trigger" aria-expanded="${i === 0 ? "true" : "false"}">
              <span>${escapeHtml(q)}</span>
              <span class="faq-plus">+</span>
            </button>
            <div class="faq-answer">
              <p>${escapeHtml(a)}</p>
            </div>
          </div>
        `;
      })
      .join("");
  }

  /* ==================== BOOKING FORM ENGINE ==================== */
  function findNearestAvailableDate() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startM = String(RS.state.settings.bookingStartMonth || "").trim();
    const endM = String(RS.state.settings.bookingEndMonth || "").trim();

    let scanStart = today;
    if (/^\d{4}-\d{2}$/.test(startM)) {
      const [sy, sm] = startM.split("-").map(Number);
      const firstOfStart = new Date(sy, sm - 1, 1);
      if (firstOfStart > scanStart) scanStart = firstOfStart;
    }

    let scanEnd = new Date(scanStart.getFullYear(), scanStart.getMonth(), scanStart.getDate() + 90);
    if (/^\d{4}-\d{2}$/.test(endM)) {
      const [ey, em] = endM.split("-").map(Number);
      scanEnd = new Date(ey, em, 0); // Last day of endM
    }

    for (let i = 0; i < 400; i++) {
      const candidate = new Date(scanStart.getFullYear(), scanStart.getMonth(), scanStart.getDate() + i);
      if (candidate > scanEnd) break;
      const iso = RS.storage.formatDateISO(candidate);
      const status = RS.storage.getDateAvailabilityStatus(iso, bookingDraft.designId);
      if (status === "open" || status === "limited") {
        return iso;
      }
    }
    return "";
  }

  function updateHeroNextAvailable() {
    const el = document.getElementById("heroNextAvailable");
    if (!el) return;
    const nextDate = findNearestAvailableDate();
    if (!nextDate) {
      el.textContent = currentLang === "bm" ? "Tiada slot buat masa ini" : "No open slots in window";
      return;
    }
    const slots = RS.storage.getAvailableSlotsForDate(nextDate, "design-1").filter((s) => s.available);
    const firstSlot = slots.length ? RS.storage.formatTime12h(slots[0].slot) : "Open";
    el.textContent = `${RS.storage.formatDisplayDate(nextDate, currentLang)} • ${firstSlot}`;
  }

  function renderBookingSelectors() {
    const designBox = document.getElementById("bookingDesignOptions");
    const pkgBox = document.getElementById("bookingPackageOptions");
    const addonsBox = document.getElementById("bookingAddonsGrid");
    const currency = RS.state.settings.currency;

    if (designBox) {
      const designCards = RS.state.designs
        .map(
          (d) => `
          <button type="button" class="choice-card ${bookingDraft.designId === d.id ? "selected" : ""}" data-draft-design="${escapeHtml(d.id)}">
            <span class="choice-kicker">${escapeHtml(d.code)}</span>
            <strong>${escapeHtml(d.name)}</strong>
            <small>${escapeHtml(d.subtitle)}</small>
          </button>
        `
        )
        .join("");

      const bothCard = `
        <button type="button" class="choice-card ${bookingDraft.designId === "both" ? "selected" : ""}" data-draft-design="both">
          <span class="choice-kicker">COMBO</span>
          <strong>Both Studio Sets</strong>
          <small>Set 01 + Set 02 access</small>
        </button>
      `;
      designBox.innerHTML = designCards + bothCard;
    }

    if (pkgBox) {
      pkgBox.innerHTML = RS.state.packages
        .map(
          (p) => `
          <button type="button" class="choice-card ${bookingDraft.packageId === p.id ? "selected" : ""}" data-draft-pkg="${escapeHtml(p.id)}">
            <span class="choice-kicker">${escapeHtml(p.duration)}</span>
            <strong>${escapeHtml(p.name)}</strong>
            <small>${escapeHtml(currency)}${escapeHtml(p.price)} • up to ${escapeHtml(p.maxPax)} pax</small>
          </button>
        `
        )
        .join("");
    }

    if (addonsBox) {
      const isGrand = bookingDraft.packageId === "pkg-grand";
      addonsBox.innerHTML = RS.state.addons
        .map((a) => {
          const isIncludedFree = a.id === "addon-both-sets" && isGrand;
          const checked = bookingDraft.addons.includes(a.id) || isIncludedFree;
          return `
            <label class="addon-item ${checked ? "checked" : ""}">
              <input type="checkbox" value="${escapeHtml(a.id)}" ${checked ? "checked" : ""} ${isIncludedFree ? "disabled" : ""} data-draft-addon />
              <div class="addon-info">
                <strong>${escapeHtml(a.name)}</strong>
                <small>${isIncludedFree ? "Included in Grand Suite" : escapeHtml(a.desc)}</small>
              </div>
              <span class="addon-price">${isIncludedFree ? "Free" : `+${escapeHtml(currency)}${escapeHtml(a.price)}`}</span>
            </label>
          `;
        })
        .join("");
    }
  }

  function renderCalendar() {
    const daysGrid = document.getElementById("calendarDays");
    const monthLabel = document.getElementById("calMonthLabel");
    const prevBtn = document.getElementById("calPrevBtn");
    const nextBtn = document.getElementById("calNextBtn");
    const windowBanner = document.getElementById("bookingWindowBanner");
    if (!daysGrid || !monthLabel) return;

    const windowLabel = RS.storage.getBookingWindowLabel(currentLang);
    if (windowBanner) {
      if (windowLabel) {
        const prefix = currentLang === "bm" ? "Tempahan dibuka:" : "Bookings open:";
        windowBanner.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg><span>${prefix} <strong>${escapeHtml(windowLabel)}</strong></span>`;
        windowBanner.hidden = false;
      } else {
        windowBanner.hidden = true;
      }
    }

    const viewDate = new Date(calendarViewYear, calendarViewMonth, 1);
    const viewYm = `${calendarViewYear}-${String(calendarViewMonth + 1).padStart(2, "0")}`;
    const now = new Date();
    const currentYm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const startM = String(RS.state.settings.bookingStartMonth || "").trim();
    const endM = String(RS.state.settings.bookingEndMonth || "").trim();

    if (prevBtn) {
      const minYm = startM && startM > currentYm ? startM : currentYm;
      prevBtn.disabled = viewYm <= minYm;
    }
    if (nextBtn) {
      nextBtn.disabled = Boolean(endM && viewYm >= endM);
    }

    monthLabel.textContent = viewDate.toLocaleDateString(currentLang === "bm" ? "ms-MY" : "en-MY", {
      month: "long",
      year: "numeric"
    });

    const firstWeekday = viewDate.getDay();
    const totalDays = new Date(calendarViewYear, calendarViewMonth + 1, 0).getDate();
    const todayIso = RS.storage.formatDateISO(now);

    let html = "";
    for (let i = 0; i < firstWeekday; i++) {
      html += `<span class="cal-day empty"></span>`;
    }

    for (let day = 1; day <= totalDays; day++) {
      const iso = RS.storage.formatDateISO(new Date(calendarViewYear, calendarViewMonth, day));
      const status = RS.storage.getDateAvailabilityStatus(iso, bookingDraft.designId);
      const disabled = status === "past" || status === "outside" || status === "blocked" || status === "full";
      const isSelected = bookingDraft.date === iso;
      const isToday = iso === todayIso;

      html += `
        <button type="button"
          class="cal-day status-${status} ${isSelected ? "selected" : ""} ${isToday ? "today" : ""}"
          data-cal-date="${iso}"
          ${disabled ? "disabled" : ""}>
          <span>${day}</span>
          ${!disabled ? '<i class="cal-dot"></i>' : ""}
        </button>
      `;
    }
    daysGrid.innerHTML = html;
  }

  function renderTimeSlots() {
    const grid = document.getElementById("timeSlotsGrid");
    const dateLabel = document.getElementById("selectedDateLabel");
    if (!grid || !dateLabel) return;

    if (!bookingDraft.date) {
      dateLabel.textContent = "Select a date";
      grid.innerHTML = `<div class="slots-empty">Pick an available date on the calendar to view open slots.</div>`;
      return;
    }

    dateLabel.textContent = RS.storage.formatDisplayDate(bookingDraft.date, currentLang);
    const slots = RS.storage.getAvailableSlotsForDate(bookingDraft.date, bookingDraft.designId);

    if (!slots.length) {
      grid.innerHTML = `<div class="slots-empty">Studio is closed on this date. Please choose another day.</div>`;
      bookingDraft.timeSlot = "";
      return;
    }

    // Clear selected slot if it became unavailable after switching design/date
    const currentValid = slots.find((s) => s.slot === bookingDraft.timeSlot && s.available);
    if (!currentValid) {
      const firstOpen = slots.find((s) => s.available);
      bookingDraft.timeSlot = firstOpen ? firstOpen.slot : "";
    }

    grid.innerHTML = slots
      .map(
        (s) => `
        <button type="button"
          class="slot-btn ${bookingDraft.timeSlot === s.slot ? "selected" : ""}"
          data-slot="${escapeHtml(s.slot)}"
          ${!s.available ? "disabled" : ""}>
          ${escapeHtml(RS.storage.formatTime12h(s.slot))}
        </button>
      `
      )
      .join("");
  }

  function updateSummary() {
    const s = RS.state.settings;
    const design = RS.storage.getDesignById(bookingDraft.designId);
    const pkg = RS.storage.getPackageById(bookingDraft.packageId);
    const pricing = RS.storage.calculatePricing({
      designId: bookingDraft.designId,
      packageId: bookingDraft.packageId,
      pax: bookingDraft.pax,
      addonIds: bookingDraft.addons
    });

    const setText = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };

    setText("sumDesign", design ? `${design.name} (${design.code})` : "—");
    setText("sumPackage", pkg ? `${pkg.name} (${pkg.duration})` : "—");
    setText("sumDate", bookingDraft.date ? RS.storage.formatDisplayDate(bookingDraft.date, currentLang) : "Select date");
    setText("sumTime", bookingDraft.timeSlot ? RS.storage.formatTime12h(bookingDraft.timeSlot) : "Select time");
    setText("sumPax", `${bookingDraft.pax} pax`);
    setText("sumTotal", `${s.currency} ${pricing.total}`);
    setText("sumDepositLabel", `${pricing.depositPercent}% Booking Deposit`);
    setText("sumDeposit", `${s.currency} ${pricing.deposit}`);

    const paxHint = document.getElementById("paxHint");
    if (paxHint && pkg) {
      paxHint.textContent =
        pricing.extraPaxCount > 0
          ? `Includes ${pkg.maxPax} pax • +${pricing.extraPaxCount} extra pax (+${s.currency}${pricing.extraPaxTotal})`
          : `Up to ${pkg.maxPax} pax included (+${s.currency}${s.extraPaxFee}/extra pax)`;
    }

    const bd = document.getElementById("sumBreakdown");
    if (bd && pkg) {
      const lines = [
        `<div class="bd-line"><span>${escapeHtml(pkg.name)}</span><span>${s.currency} ${pricing.basePrice}</span></div>`
      ];
      if (pricing.bothSetsFee > 0) {
        lines.push(`<div class="bd-line"><span>Both Studio Sets Upgrade</span><span>+ ${s.currency} ${pricing.bothSetsFee}</span></div>`);
      }
      if (pricing.extraPaxTotal > 0) {
        lines.push(`<div class="bd-line"><span>Extra Pax (×${pricing.extraPaxCount})</span><span>+ ${s.currency} ${pricing.extraPaxTotal}</span></div>`);
      }
      bookingDraft.addons.forEach((aid) => {
        if (aid === "addon-both-sets" && pkg.id === "pkg-grand") return;
        const found = RS.state.addons.find((a) => a.id === aid);
        if (found) {
          lines.push(`<div class="bd-line"><span>${escapeHtml(found.name)}</span><span>+ ${s.currency} ${found.price}</span></div>`);
        }
      });
      bd.innerHTML = lines.join("");
    }
  }

  function showConfirmationReceipt(booking) {
    const s = RS.state.settings;
    const design = RS.storage.getDesignById(booking.designId);
    const pkg = RS.storage.getPackageById(booking.packageId);
    const waUrl = RS.storage.buildWhatsAppUrl(
      s.whatsappNumber,
      RS.storage.buildBookingWhatsAppMessage(booking)
    );

    const content = document.getElementById("confirmModalContent");
    content.innerHTML = `
      <span class="eyebrow">RESERVATION RECEIVED</span>
      <h2 id="confirmModalTitle" class="modal-title">Slot Reserved!</h2>
      <p class="modal-sub">
        Your slot is locked in our schedule. Send your booking slip via WhatsApp now to complete your ${s.depositPercent}% deposit.
      </p>
      <div class="receipt-box">
        <div class="receipt-row"><span>Booking Reference</span><strong><code>${escapeHtml(booking.id)}</code></strong></div>
        <div class="receipt-row"><span>Status</span><span class="status-badge status-${escapeHtml(booking.status)}">${escapeHtml(booking.status)}</span></div>
        <div class="receipt-row"><span>Name</span><strong>${escapeHtml(booking.customerName)}</strong></div>
        <div class="receipt-row"><span>WhatsApp</span><strong>${escapeHtml(booking.phone)}</strong></div>
        <div class="receipt-row"><span>Studio Design</span><strong>${escapeHtml(design.name)} (${escapeHtml(design.code)})</strong></div>
        <div class="receipt-row"><span>Package</span><strong>${escapeHtml(pkg.name)} (${escapeHtml(pkg.duration)})</strong></div>
        <div class="receipt-row"><span>Date &amp; Time</span><strong>${escapeHtml(RS.storage.formatDisplayDate(booking.date, "en"))} • ${escapeHtml(RS.storage.formatTime12h(booking.timeSlot))}</strong></div>
        <div class="receipt-row"><span>Guests</span><strong>${escapeHtml(booking.pax)} pax</strong></div>
        <div class="receipt-row"><span>Total Estimate</span><strong>${escapeHtml(s.currency)} ${escapeHtml(booking.totalPrice)}</strong></div>
        <div class="receipt-row"><span>Booking Deposit (${s.depositPercent}%)</span><strong>${escapeHtml(s.currency)} ${escapeHtml(booking.depositAmount)}</strong></div>
      </div>
      <div class="modal-footer-actions" style="justify-content:space-between;">
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn btn-outline btn-sm" id="copyRefBtn" data-copy-ref="${escapeHtml(booking.id)}">Copy Ref</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="window.print()">Print Slip</button>
        </div>
        <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener" class="btn btn-whatsapp">
          Send via WhatsApp →
        </a>
      </div>
    `;

    openModal("confirmModal");
  }

  /* ==================== CHECK BOOKING TRACKER ==================== */
  async function handleTrackSearch(query) {
    const container = document.getElementById("trackResults");
    const clean = String(query || "").trim().toLowerCase();
    const digits = clean.replace(/[^0-9]/g, "");

    let matches = [];
    if (RS.sheets && RS.sheets.isConfigured()) {
      container.innerHTML = `<p class="modal-sub" style="margin:0;">Searching studio records...</p>`;
      try {
        matches = await RS.sheets.lookupBooking(query);
      } catch (err) {
        console.error("Google Sheets lookup error:", err);
        container.innerHTML = `<p class="modal-sub" style="margin:0; color:#a43737;">Could not reach booking sheet right now. Please try again or contact us via WhatsApp.</p>`;
        return;
      }
    } else {
      matches = RS.state.bookings.filter((b) => {
        const idMatch = b.id.toLowerCase().includes(clean);
        const phoneDigits = String(b.phone || "").replace(/[^0-9]/g, "");
        const phoneMatch = digits.length >= 6 && phoneDigits.includes(digits);
        return idMatch || phoneMatch;
      });
    }

    if (!matches.length) {
      container.innerHTML = `<p class="modal-sub" style="margin:0;">No booking found for "<strong>${escapeHtml(query)}</strong>". Double-check your reference ID or message us on WhatsApp.</p>`;
      return;
    }

    const s = RS.state.settings;
    container.innerHTML = matches
      .map((b) => {
        const design = RS.storage.getDesignById(b.designId);
        const pkg = RS.storage.getPackageById(b.packageId);
        const waUrl = RS.storage.buildWhatsAppUrl(
          s.whatsappNumber,
          `Salam ${s.studioName}, I would like to follow up on my booking ${b.id} (${b.customerName}) on ${b.date} at ${RS.storage.formatTime12h(b.timeSlot)}.`
        );
        return `
          <div class="track-card">
            <div class="track-card-top">
              <strong><code>${escapeHtml(b.id)}</code></strong>
              <span class="status-badge status-${escapeHtml(b.status)}">${escapeHtml(b.status)}</span>
            </div>
            <div style="font-size:14px; color:var(--ink-secondary); margin-bottom:12px;">
              <div><strong>${escapeHtml(b.customerName)}</strong> • ${escapeHtml(b.pax)} pax</div>
              <div>${escapeHtml(design.name)} — ${escapeHtml(pkg.name)}</div>
              <div>${escapeHtml(RS.storage.formatDisplayDate(b.date, currentLang))} at ${escapeHtml(RS.storage.formatTime12h(b.timeSlot))}</div>
              <div>Total: <strong>${escapeHtml(s.currency)} ${escapeHtml(b.totalPrice)}</strong> (${escapeHtml(b.paymentStatus)})</div>
            </div>
            <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm">WhatsApp About This Booking</a>
          </div>
        `;
      })
      .join("");
  }

  /* ==================== EVENT WIRING ==================== */
  function setupScrollReveal() {
    const els = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    els.forEach((el) => observer.observe(el));
  }

  function selectDesignAndScroll(designId) {
    bookingDraft.designId = designId;
    if (designId !== "both") {
      bookingDraft.addons = bookingDraft.addons.filter((x) => x !== "addon-both-sets");
    }
    renderBookingSelectors();
    renderCalendar();
    renderTimeSlots();
    updateSummary();
    document.getElementById("booking").scrollIntoView({ behavior: "smooth" });
    const d = RS.storage.getDesignById(designId);
    showToast(`Selected ${d.name} for booking`);
  }

  function selectPackageAndScroll(pkgId) {
    bookingDraft.packageId = pkgId;
    if (pkgId === "pkg-grand") {
      bookingDraft.designId = "both";
    }
    renderBookingSelectors();
    renderCalendar();
    renderTimeSlots();
    updateSummary();
    document.getElementById("booking").scrollIntoView({ behavior: "smooth" });
    const p = RS.storage.getPackageById(pkgId);
    showToast(`Selected ${p.name} package`);
  }

  function bindEvents() {
    // Language Switch
    document.getElementById("langToggle")?.addEventListener("click", () => {
      currentLang = currentLang === "en" ? "bm" : "en";
      refreshPublicUI();
      showToast(currentLang === "en" ? "Language switched to English" : "Bahasa ditukar ke Bahasa Melayu");
    });

    // Mobile nav toggle
    const mobileBtn = document.getElementById("mobileMenuBtn");
    const mobileNav = document.getElementById("mobileNav");
    mobileBtn?.addEventListener("click", () => {
      const open = mobileNav.classList.toggle("open");
      mobileBtn.setAttribute("aria-expanded", String(open));
    });
    mobileNav?.querySelectorAll("a").forEach((a) =>
      a.addEventListener("click", () => {
        mobileNav.classList.remove("open");
        mobileBtn.setAttribute("aria-expanded", "false");
      })
    );

    // Delegated clicks across public UI
    document.addEventListener("click", (e) => {
      const target = e.target;

      // Close modal buttons or backdrop click
      const closeBtn = target.closest("[data-close-modal]");
      if (closeBtn) {
        closeModal(closeBtn.getAttribute("data-close-modal"));
        return;
      }
      if (target.classList.contains("modal-backdrop")) {
        closeModal(target.id);
        return;
      }

      // Design cards
      const bookDesignBtn = target.closest("[data-book-design]");
      if (bookDesignBtn) {
        selectDesignAndScroll(bookDesignBtn.getAttribute("data-book-design"));
        return;
      }
      const viewDesignBtn = target.closest("[data-view-design]");
      if (viewDesignBtn) {
        openDesignModal(viewDesignBtn.getAttribute("data-view-design"));
        return;
      }
      const modalBookBtn = target.closest("[data-modal-book-design]");
      if (modalBookBtn) {
        closeModal("designModal");
        selectDesignAndScroll(modalBookBtn.getAttribute("data-modal-book-design"));
        return;
      }
      const waDesignBtn = target.closest("[data-wa-design]");
      if (waDesignBtn) {
        const name = waDesignBtn.getAttribute("data-wa-design");
        const url = RS.storage.buildWhatsAppUrl(
          RS.state.settings.whatsappNumber,
          `Salam ${RS.state.settings.studioName}! I would like to ask about the "${name}" studio design.`
        );
        window.open(url, "_blank", "noopener");
        return;
      }
      const lightboxThumb = target.closest("[data-lightbox-src]");
      if (lightboxThumb) {
        const mainImg = document.getElementById("designLightboxMain");
        if (mainImg) mainImg.src = lightboxThumb.getAttribute("data-lightbox-src");
        return;
      }

      // Package card CTA
      const selectPkgBtn = target.closest("[data-select-pkg]");
      if (selectPkgBtn) {
        selectPackageAndScroll(selectPkgBtn.getAttribute("data-select-pkg"));
        return;
      }

      // Booking form draft selectors
      const draftDesign = target.closest("[data-draft-design]");
      if (draftDesign) {
        bookingDraft.designId = draftDesign.getAttribute("data-draft-design");
        if (bookingDraft.designId !== "both") {
          bookingDraft.addons = bookingDraft.addons.filter((x) => x !== "addon-both-sets");
        }
        renderBookingSelectors();
        renderCalendar();
        renderTimeSlots();
        updateSummary();
        return;
      }
      const draftPkg = target.closest("[data-draft-pkg]");
      if (draftPkg) {
        bookingDraft.packageId = draftPkg.getAttribute("data-draft-pkg");
        if (bookingDraft.packageId === "pkg-grand") {
          bookingDraft.designId = "both";
        }
        renderBookingSelectors();
        renderCalendar();
        renderTimeSlots();
        updateSummary();
        return;
      }
      const calDayBtn = target.closest("[data-cal-date]");
      if (calDayBtn && !calDayBtn.disabled) {
        bookingDraft.date = calDayBtn.getAttribute("data-cal-date");
        renderCalendar();
        renderTimeSlots();
        updateSummary();
        return;
      }
      const slotBtn = target.closest("[data-slot]");
      if (slotBtn && !slotBtn.disabled) {
        bookingDraft.timeSlot = slotBtn.getAttribute("data-slot");
        renderTimeSlots();
        updateSummary();
        return;
      }

      // FAQ Accordion
      const faqTrigger = target.closest(".faq-trigger");
      if (faqTrigger) {
        const item = faqTrigger.closest(".faq-item");
        const isOpen = item.classList.toggle("open");
        faqTrigger.setAttribute("aria-expanded", String(isOpen));
        return;
      }

      // Copy Booking Ref
      const copyRefBtn = target.closest("[data-copy-ref]");
      if (copyRefBtn) {
        const ref = copyRefBtn.getAttribute("data-copy-ref");
        if (navigator.clipboard) {
          navigator.clipboard.writeText(ref).then(() => showToast(`Copied ${ref}`));
        } else {
          showToast(`Reference: ${ref}`);
        }
        return;
      }

      // Floating WhatsApp quick items
      const waQuick = target.closest("[data-wa-msg]");
      if (waQuick) {
        const msg = waQuick.getAttribute("data-wa-msg");
        window.open(RS.storage.buildWhatsAppUrl(RS.state.settings.whatsappNumber, msg), "_blank", "noopener");
        document.getElementById("waFabMenu").hidden = true;
        return;
      }
    });

    // Add-ons checkbox change
    document.getElementById("bookingAddonsGrid")?.addEventListener("change", (e) => {
      if (e.target.matches("[data-draft-addon]")) {
        const val = e.target.value;
        if (e.target.checked) {
          if (!bookingDraft.addons.includes(val)) bookingDraft.addons.push(val);
          if (val === "addon-both-sets") bookingDraft.designId = "both";
        } else {
          bookingDraft.addons = bookingDraft.addons.filter((x) => x !== val);
          if (val === "addon-both-sets" && bookingDraft.designId === "both" && bookingDraft.packageId !== "pkg-grand") {
            bookingDraft.designId = RS.state.designs[0]?.id || "design-1";
          }
        }
        renderBookingSelectors();
        renderCalendar();
        renderTimeSlots();
        updateSummary();
      }
    });

    // Calendar month nav
    document.getElementById("calPrevBtn")?.addEventListener("click", () => {
      calendarViewMonth -= 1;
      if (calendarViewMonth < 0) {
        calendarViewMonth = 11;
        calendarViewYear -= 1;
      }
      renderCalendar();
    });
    document.getElementById("calNextBtn")?.addEventListener("click", () => {
      calendarViewMonth += 1;
      if (calendarViewMonth > 11) {
        calendarViewMonth = 0;
        calendarViewYear += 1;
      }
      renderCalendar();
    });

    // Pax stepper
    const paxInput = document.getElementById("custPax");
    document.getElementById("paxMinus")?.addEventListener("click", () => {
      bookingDraft.pax = Math.max(1, bookingDraft.pax - 1);
      paxInput.value = bookingDraft.pax;
      updateSummary();
    });
    document.getElementById("paxPlus")?.addEventListener("click", () => {
      bookingDraft.pax = Math.min(20, bookingDraft.pax + 1);
      paxInput.value = bookingDraft.pax;
      updateSummary();
    });

    // Booking Form Submission
    document.getElementById("bookingForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const errBanner = document.getElementById("bookingErrorBanner");
      const submitBtn = e.target.querySelector('button[type="submit"]');
      errBanner.hidden = true;

      const name = document.getElementById("custName").value.trim();
      const phone = document.getElementById("custPhone").value.trim();
      const email = document.getElementById("custEmail").value.trim();
      const notes = document.getElementById("custNotes").value.trim();

      if (!bookingDraft.date || !bookingDraft.timeSlot) {
        errBanner.textContent = "Please select an available date and time slot first.";
        errBanner.hidden = false;
        return;
      }
      if (!RS.storage.isDateInBookingWindow(bookingDraft.date)) {
        const win = RS.storage.getBookingWindowLabel(currentLang);
        errBanner.textContent = `Bookings are only open for ${win}. Please pick a date within the allowed months.`;
        errBanner.hidden = false;
        return;
      }
      if (!name || !phone) {
        errBanner.textContent = "Please enter your full name and WhatsApp / phone number.";
        errBanner.hidden = false;
        return;
      }

      const originalBtnHtml = submitBtn ? submitBtn.innerHTML : "";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Reserving slot...";
      }

      try {
        // Re-verify live slot availability from Google Sheets before saving
        if (RS.sheets && RS.sheets.isConfigured()) {
          RS.state.bookedSlots = await RS.sheets.fetchBookedSlots();
        }

        if (RS.storage.isSlotTaken(bookingDraft.date, bookingDraft.timeSlot, bookingDraft.designId)) {
          errBanner.textContent = "Sorry, that time slot was just reserved. Please select another slot.";
          errBanner.hidden = false;
          renderCalendar();
          renderTimeSlots();
          return;
        }

        const pricing = RS.storage.calculatePricing({
          designId: bookingDraft.designId,
          packageId: bookingDraft.packageId,
          pax: bookingDraft.pax,
          addonIds: bookingDraft.addons
        });

        const newBooking = {
          id: RS.storage.generateBookingId(),
          customerName: name,
          phone: RS.storage.sanitizePhone(phone),
          email,
          designId: bookingDraft.designId,
          packageId: bookingDraft.packageId,
          date: bookingDraft.date,
          timeSlot: bookingDraft.timeSlot,
          pax: bookingDraft.pax,
          addons: [...bookingDraft.addons],
          notes,
          totalPrice: pricing.total,
          depositAmount: pricing.deposit,
          paymentStatus: "Unpaid",
          status: "Pending",
          createdAt: new Date().toISOString()
        };

        if (RS.sheets && RS.sheets.isConfigured()) {
          await RS.sheets.createBooking(newBooking);
          if (!Array.isArray(RS.state.bookedSlots)) RS.state.bookedSlots = [];
          RS.state.bookedSlots.push({
            date: newBooking.date,
            timeSlot: newBooking.timeSlot,
            designId: newBooking.designId
          });
          if (RS.state.adminLoaded) {
            RS.state.bookings.unshift(newBooking);
          }
        } else {
          RS.state.bookings.unshift(newBooking);
          RS.storage.saveState(RS.state);
        }

        // Reset customer fields & re-render slots so the new booking immediately blocks the slot
        document.getElementById("custName").value = "";
        document.getElementById("custPhone").value = "";
        document.getElementById("custEmail").value = "";
        document.getElementById("custNotes").value = "";
        bookingDraft.addons = [];

        refreshPublicUI();
        showConfirmationReceipt(newBooking);
        showToast(`Booking ${newBooking.id} confirmed!`);
      } catch (err) {
        console.error("Booking submission failed:", err);
        errBanner.textContent = "Could not save booking right now (" + (err.message || "network error") + "). Please try again or book via WhatsApp.";
        errBanner.hidden = false;
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnHtml;
        }
      }
    });

    // "Or Ask via WhatsApp" button inside booking form
    document.getElementById("bookingWhatsappAskBtn")?.addEventListener("click", () => {
      const design = RS.storage.getDesignById(bookingDraft.designId);
      const pkg = RS.storage.getPackageById(bookingDraft.packageId);
      const dateText = bookingDraft.date ? RS.storage.formatDisplayDate(bookingDraft.date, "en") : "a suitable date";
      const timeText = bookingDraft.timeSlot ? RS.storage.formatTime12h(bookingDraft.timeSlot) : "any open time";
      const msg = `Salam ${RS.state.settings.studioName}! I'm interested in booking *${design.name}* (${pkg.name}) on ${dateText} at ${timeText} for ${bookingDraft.pax} pax. Could you assist?`;
      window.open(RS.storage.buildWhatsAppUrl(RS.state.settings.whatsappNumber, msg), "_blank", "noopener");
    });

    // Hero WhatsApp CTA
    document.getElementById("heroWhatsappBtn")?.addEventListener("click", () => {
      const msg = `Salam ${RS.state.settings.studioName}! I'd like to inquire about booking a Raya studio portrait session.`;
      window.open(RS.storage.buildWhatsAppUrl(RS.state.settings.whatsappNumber, msg), "_blank", "noopener");
    });

    // Contact WhatsApp Quick Inquiry Chips
    const waTextArea = document.getElementById("contactWaMessage");
    document.querySelectorAll("#waTopicChips .chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll("#waTopicChips .chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        waTextArea.value = chip.getAttribute("data-msg");
      });
    });

    document.getElementById("sendCustomWaBtn")?.addEventListener("click", () => {
      const msg =
        waTextArea.value.trim() ||
        `Salam ${RS.state.settings.studioName}! I would like to ask about your Raya studio sessions.`;
      window.open(RS.storage.buildWhatsAppUrl(RS.state.settings.whatsappNumber, msg), "_blank", "noopener");
    });

    // Floating WhatsApp FAB
    const waFabMenu = document.getElementById("waFabMenu");
    document.getElementById("waFabBtn")?.addEventListener("click", () => {
      waFabMenu.hidden = !waFabMenu.hidden;
    });
    document.getElementById("waFabClose")?.addEventListener("click", () => {
      waFabMenu.hidden = true;
    });

    // Check Booking Modal triggers
    const openTrack = () => {
      mobileNav?.classList.remove("open");
      openModal("trackModal");
      setTimeout(() => document.getElementById("trackQueryInput")?.focus(), 80);
    };
    document.getElementById("openTrackModalBtn")?.addEventListener("click", openTrack);
    document.getElementById("mobileTrackBtn")?.addEventListener("click", openTrack);
    document.getElementById("footerTrackBtn")?.addEventListener("click", openTrack);

    document.getElementById("trackForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      handleTrackSearch(document.getElementById("trackQueryInput").value);
    });

    // ESC key closes top-most modal
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        ["adminBookingModal", "adminLoginModal", "confirmModal", "trackModal", "designModal"].forEach((id) => {
          const el = document.getElementById(id);
          if (el && !el.hidden) closeModal(id);
        });
      }
    });
  }

  function snapCalendarToBookingWindow() {
    const startM = String(RS.state.settings.bookingStartMonth || "").trim();
    const endM = String(RS.state.settings.bookingEndMonth || "").trim();
    const viewYm = `${calendarViewYear}-${String(calendarViewMonth + 1).padStart(2, "0")}`;

    if (bookingDraft.date && /^\d{4}-\d{2}-\d{2}$/.test(bookingDraft.date)) {
      const [y, m] = bookingDraft.date.split("-").map(Number);
      calendarViewYear = y;
      calendarViewMonth = m - 1;
      return;
    }

    if (startM && viewYm < startM) {
      const [sy, sm] = startM.split("-").map(Number);
      calendarViewYear = sy;
      calendarViewMonth = sm - 1;
    } else if (endM && viewYm > endM) {
      const [ey, em] = endM.split("-").map(Number);
      calendarViewYear = ey;
      calendarViewMonth = em - 1;
    }
  }

  function refreshPublicUI() {
    applyBindings();
    applyTranslations();
    renderDesigns();
    renderPackages();
    renderFaqs();

    if (!bookingDraft.date || !RS.storage.isDateInBookingWindow(bookingDraft.date)) {
      bookingDraft.date = findNearestAvailableDate();
      bookingDraft.timeSlot = "";
      snapCalendarToBookingWindow();
    }

    renderBookingSelectors();
    renderCalendar();
    renderTimeSlots();
    updateSummary();
    updateHeroNextAvailable();
  }

  // Export shared helpers for admin.js
  RS.ui = {
    escapeHtml,
    showToast,
    openModal,
    closeModal,
    renderPlaceholderSvg,
    refreshPublicUI
  };

  document.addEventListener("DOMContentLoaded", async () => {
    bindEvents();
    refreshPublicUI();
    setupScrollReveal();

    // Sync live designs, packages, blocked dates & booked slots from Google Sheets if configured
    if (RS.sheets && RS.sheets.isConfigured()) {
      try {
        await RS.storage.syncFromCloud();
        // Reset selected date if cloud data changed the allowed booking months or blocked the default
        if (
          !bookingDraft.date ||
          !RS.storage.isDateInBookingWindow(bookingDraft.date) ||
          RS.storage.getDateAvailabilityStatus(bookingDraft.date, bookingDraft.designId) !== "open"
        ) {
          bookingDraft.date = findNearestAvailableDate();
          bookingDraft.timeSlot = "";
          snapCalendarToBookingWindow();
        }
        refreshPublicUI();
      } catch (err) {
        console.warn("Could not sync from Google Sheets on load:", err);
      }
    }
  });
})(window.RayaStudio);
