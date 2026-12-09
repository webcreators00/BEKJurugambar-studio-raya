/* ==========================================================================
   RUANG RAYA STUDIO — Admin Dashboard (Google Sheets Full Sync + Local Fallback)
   ========================================================================== */

window.RayaStudio = window.RayaStudio || {};

(function (RS) {
  const SESSION_KEY = "ruang_raya_admin_authed";
  let activeTab = "overview";
  let bookingSearch = "";
  let bookingStatusFilter = "All";
  let bookingDesignFilter = "All";

  function useSheets() {
    return Boolean(RS.sheets && RS.sheets.isConfigured());
  }

  function isLocalAuthed() {
    try {
      return sessionStorage.getItem(SESSION_KEY) === "1";
    } catch (_) {
      return false;
    }
  }

  function setLocalAuthed(val) {
    try {
      if (val) sessionStorage.setItem(SESSION_KEY, "1");
      else sessionStorage.removeItem(SESSION_KEY);
    } catch (_) {
      // ignore
    }
  }

  function updateCloudBadge() {
    const badge = document.getElementById("adminCloudBadge");
    const text = document.getElementById("adminCloudText");
    if (!badge || !text) return;
    if (useSheets()) {
      badge.classList.add("connected");
      text.textContent = "Google Sheets Live";
    } else {
      badge.classList.remove("connected");
      text.textContent = "Local Demo Mode";
    }
  }

  function configureLoginModalUI() {
    const hint = document.getElementById("adminLoginHint");
    if (!hint) return;
    if (useSheets()) {
      hint.innerHTML = "Connected to <strong>Google Sheets</strong> — default passcode: <code>raya2026</code> (changeable in Admin → Settings).";
    } else {
      hint.innerHTML = "Local Demo Mode — default passcode: <code>raya2026</code> (paste your Apps Script URL in <code>js/sheets-config.js</code> for live Google Sheets sync).";
    }
  }

  async function openAdminEntry() {
    document.getElementById("mobileNav")?.classList.remove("open");

    if (useSheets()) {
      if (RS.sheets.isAdminAuthed()) {
        await showAdminOverlay();
        return;
      }
    } else if (isLocalAuthed()) {
      await showAdminOverlay();
      return;
    }

    configureLoginModalUI();
    document.getElementById("adminLoginError").hidden = true;
    document.getElementById("adminPassInput").value = "";
    RS.ui.openModal("adminLoginModal");
    setTimeout(() => document.getElementById("adminPassInput")?.focus(), 80);
  }

  async function showAdminOverlay(preloadedData) {
    const overlay = document.getElementById("adminOverlay");
    overlay.hidden = false;
    document.body.style.overflow = "hidden";
    updateCloudBadge();

    if (useSheets()) {
      if (preloadedData) {
        RS.storage.applyCloudConfig(preloadedData.config);
        RS.state.bookings = preloadedData.bookings || [];
        syncBookedSlotsFromBookings();
        RS.state.adminLoaded = true;
      } else {
        document.getElementById("adminTabContent").innerHTML =
          `<div class="admin-card"><p style="margin:0; color:var(--ink-secondary);">Loading live data from Google Sheets...</p></div>`;
        try {
          await RS.storage.syncAdminFromCloud();
        } catch (err) {
          console.error("Admin Google Sheets load failed:", err);
          RS.ui.showToast("Failed to load Google Sheets: " + (err.message || "check script URL"));
        }
      }
    }

    renderAdmin();
  }

  function hideAdminOverlay() {
    document.getElementById("adminOverlay").hidden = true;
    document.body.style.overflow = "";
    RS.ui.refreshPublicUI();
  }

  function updatePendingBadge() {
    const count = RS.state.bookings.filter((b) => b.status === "Pending").length;
    const badge = document.getElementById("adminPendingBadge");
    if (badge) {
      badge.textContent = count;
      badge.style.display = count > 0 ? "inline-block" : "none";
    }
  }

  function syncBookedSlotsFromBookings() {
    RS.state.bookedSlots = RS.state.bookings
      .filter((b) => b.status !== "Cancelled")
      .map((b) => ({ date: b.date, timeSlot: b.timeSlot, designId: b.designId }));
  }

  async function saveConfigAndRefresh(toastMessage, newPasscode) {
    try {
      await RS.storage.persistConfig(newPasscode);
      renderAdmin();
      RS.ui.refreshPublicUI();
      if (toastMessage) RS.ui.showToast(toastMessage);
    } catch (err) {
      console.error("Failed to save studio config:", err);
      RS.ui.showToast("Error saving to Google Sheets: " + (err.message || "please try again"));
    }
  }

  function renderAdmin() {
    updatePendingBadge();
    updateCloudBadge();
    document.querySelectorAll(".admin-nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === activeTab);
    });

    const titles = {
      overview: "Dashboard Overview",
      bookings: "Bookings Manager",
      designs: "Studio Sets & Photos",
      packages: "Packages & Add-ons",
      schedule: "Blocked Dates & Time Slots",
      settings: "Studio Settings & Backup"
    };
    document.getElementById("adminTabTitle").textContent = titles[activeTab] || "Admin";

    const content = document.getElementById("adminTabContent");
    if (activeTab === "overview") content.innerHTML = buildOverviewHtml();
    else if (activeTab === "bookings") content.innerHTML = buildBookingsHtml();
    else if (activeTab === "designs") content.innerHTML = buildDesignsHtml();
    else if (activeTab === "packages") content.innerHTML = buildPackagesHtml();
    else if (activeTab === "schedule") content.innerHTML = buildScheduleHtml();
    else if (activeTab === "settings") content.innerHTML = buildSettingsHtml();
  }

  /* ==================== TAB 1: OVERVIEW ==================== */
  function buildOverviewHtml() {
    const bookings = RS.state.bookings;
    const s = RS.state.settings;
    const esc = RS.ui.escapeHtml;

    const totalCount = bookings.length;
    const pendingCount = bookings.filter((b) => b.status === "Pending").length;
    const confirmedCount = bookings.filter((b) => b.status === "Confirmed" || b.status === "Completed").length;
    const estRevenue = bookings
      .filter((b) => b.status !== "Cancelled")
      .reduce((sum, b) => sum + (Number(b.totalPrice) || 0), 0);

    const d1Count = bookings.filter((b) => b.designId === "design-1" && b.status !== "Cancelled").length;
    const d2Count = bookings.filter((b) => b.designId === "design-2" && b.status !== "Cancelled").length;
    const bothCount = bookings.filter((b) => b.designId === "both" && b.status !== "Cancelled").length;
    const activeTotal = Math.max(1, d1Count + d2Count + bothCount);

    const todayIso = RS.storage.formatDateISO(new Date());
    const upcoming = [...bookings]
      .filter((b) => b.status !== "Cancelled" && b.date >= todayIso)
      .sort((a, b) => (a.date + a.timeSlot).localeCompare(b.date + b.timeSlot))
      .slice(0, 6);

    const d1 = RS.state.designs[0];
    const d2 = RS.state.designs[1];

    return `
      <div class="kpi-grid">
        <div class="kpi-card">
          <span class="mini-label">Total Bookings</span>
          <strong>${totalCount}</strong>
          <small>${useSheets() ? "Live in Google Sheets" : "Stored locally"}</small>
        </div>
        <div class="kpi-card">
          <span class="mini-label">Pending Review</span>
          <strong>${pendingCount}</strong>
          <small>Awaiting deposit / confirm</small>
        </div>
        <div class="kpi-card">
          <span class="mini-label">Confirmed &amp; Done</span>
          <strong>${confirmedCount}</strong>
          <small>Locked studio sessions</small>
        </div>
        <div class="kpi-card">
          <span class="mini-label">Projected Revenue</span>
          <strong>${esc(s.currency)} ${estRevenue.toLocaleString()}</strong>
          <small>Excluding cancelled slots</small>
        </div>
      </div>

      <div class="admin-card">
        <div class="admin-card-header">
          <h3>Studio Set Breakdown</h3>
          <button type="button" class="btn btn-outline btn-sm" data-jump-tab="designs">Manage Set Photos →</button>
        </div>
        <div class="admin-breakdown-grid">
          <div style="padding:14px; border-radius:10px; background:var(--surface-soft); border:1px solid var(--border);">
            <span class="mini-label">${esc(d1 ? d1.code : "SET 01")}</span>
            <strong>${esc(d1 ? d1.name : "Design 1")}</strong>
            <div style="font-size:13px; color:var(--ink-secondary); margin-top:4px;">${d1Count} bookings (${Math.round((d1Count / activeTotal) * 100)}%) • ${d1 && d1.coverImage ? "Photo attached ✓" : "Placeholder active"}</div>
          </div>
          <div style="padding:14px; border-radius:10px; background:var(--surface-soft); border:1px solid var(--border);">
            <span class="mini-label">${esc(d2 ? d2.code : "SET 02")}</span>
            <strong>${esc(d2 ? d2.name : "Design 2")}</strong>
            <div style="font-size:13px; color:var(--ink-secondary); margin-top:4px;">${d2Count} bookings (${Math.round((d2Count / activeTotal) * 100)}%) • ${d2 && d2.coverImage ? "Photo attached ✓" : "Placeholder active"}</div>
          </div>
          <div style="padding:14px; border-radius:10px; background:var(--surface-soft); border:1px solid var(--border);">
            <span class="mini-label">COMBO</span>
            <strong>Both Studio Sets</strong>
            <div style="font-size:13px; color:var(--ink-secondary); margin-top:4px;">${bothCount} bookings (${Math.round((bothCount / activeTotal) * 100)}%)</div>
          </div>
        </div>
      </div>

      <div class="admin-card">
        <div class="admin-card-header">
          <h3>Upcoming Sessions</h3>
          <button type="button" class="btn btn-outline btn-sm" data-jump-tab="bookings">View All Bookings →</button>
        </div>
        ${
          upcoming.length
            ? `<div class="table-wrap">${buildBookingsTableHtml(upcoming)}</div>`
            : `<p style="color:var(--ink-muted); margin:0;">No upcoming bookings scheduled yet.</p>`
        }
      </div>
    `;
  }

  /* ==================== TAB 2: BOOKINGS CRUD ==================== */
  function buildBookingsTableHtml(rows) {
    const esc = RS.ui.escapeHtml;
    const s = RS.state.settings;

    if (!rows.length) {
      return `<p style="color:var(--ink-muted); padding:16px 0; margin:0;">No bookings match your current filter.</p>`;
    }

    return `
      <table class="admin-table">
        <thead>
          <tr>
            <th>Ref &amp; Customer</th>
            <th>Studio Set &amp; Package</th>
            <th>Schedule</th>
            <th>Total &amp; Payment</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map((b) => {
              const design = RS.storage.getDesignById(b.designId);
              const pkg = RS.storage.getPackageById(b.packageId);
              const waUrl = RS.storage.buildWhatsAppUrl(
                b.phone,
                RS.storage.buildAdminCustomerWhatsAppMessage(b)
              );
              return `
                <tr>
                  <td>
                    <div><strong>${esc(b.customerName)}</strong></div>
                    <div style="font-size:12px; color:var(--ink-muted);"><code>${esc(b.id)}</code> • ${esc(b.phone)}</div>
                    ${b.notes ? `<div style="font-size:11.5px; color:var(--ink-secondary); margin-top:3px;">Note: ${esc(b.notes)}</div>` : ""}
                  </td>
                  <td>
                    <div><strong>${esc(design ? design.name : b.designId)}</strong></div>
                    <div style="font-size:12px; color:var(--ink-muted);">${esc(pkg ? pkg.name : b.packageId)} • ${esc(b.pax)} pax</div>
                  </td>
                  <td>
                    <div><strong>${esc(RS.storage.formatDisplayDate(b.date, "en"))}</strong></div>
                    <div style="font-size:12px; color:var(--ink-muted);">${esc(RS.storage.formatTime12h(b.timeSlot))}</div>
                  </td>
                  <td>
                    <div><strong>${esc(s.currency)} ${esc(b.totalPrice)}</strong></div>
                    <div style="font-size:12px; color:var(--ink-muted);">${esc(b.paymentStatus)}</div>
                  </td>
                  <td>
                    <span class="status-badge status-${esc(b.status)}">${esc(b.status)}</span>
                  </td>
                  <td>
                    <div class="row-actions">
                      ${
                        b.status === "Pending"
                          ? `<button type="button" class="icon-pill-btn" data-quick-status="${esc(b.id)}" data-new-status="Confirmed">Confirm</button>`
                          : ""
                      }
                      <button type="button" class="icon-pill-btn" data-edit-booking="${esc(b.id)}">Edit</button>
                      <a href="${esc(waUrl)}" target="_blank" rel="noopener" class="icon-pill-btn wa">WhatsApp</a>
                      <button type="button" class="icon-pill-btn danger" data-delete-booking="${esc(b.id)}">Delete</button>
                    </div>
                  </td>
                </tr>
              `;
            })
            .join("")}
        </tbody>
      </table>
    `;
  }

  function buildBookingsHtml() {
    const esc = RS.ui.escapeHtml;
    const filtered = RS.state.bookings.filter((b) => {
      if (bookingStatusFilter !== "All" && b.status !== bookingStatusFilter) return false;
      if (bookingDesignFilter !== "All" && b.designId !== bookingDesignFilter) return false;
      if (bookingSearch.trim()) {
        const q = bookingSearch.trim().toLowerCase();
        const hay = `${b.id} ${b.customerName} ${b.phone} ${b.email || ""} ${b.date} ${b.notes || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const designOpts = RS.state.designs
      .map((d) => `<option value="${esc(d.id)}" ${bookingDesignFilter === d.id ? "selected" : ""}>${esc(d.name)}</option>`)
      .join("");

    return `
      <div class="admin-card">
        <div class="admin-filters">
          <input type="search" id="adminBookingSearch" value="${esc(bookingSearch)}" placeholder="Search by ref, customer name, phone, or date..." />
          <select id="adminStatusFilter">
            ${["All", "Pending", "Confirmed", "Completed", "Cancelled"]
              .map((st) => `<option value="${st}" ${bookingStatusFilter === st ? "selected" : ""}>Status: ${st}</option>`)
              .join("")}
          </select>
          <select id="adminDesignFilter">
            <option value="All" ${bookingDesignFilter === "All" ? "selected" : ""}>Design: All Sets</option>
            ${designOpts}
            <option value="both" ${bookingDesignFilter === "both" ? "selected" : ""}>Both Studio Sets</option>
          </select>
          ${useSheets() ? `<button type="button" class="btn btn-outline btn-sm" id="adminRefreshBookingsBtn">↻ Sync Sheet</button>` : ""}
        </div>
        <div class="table-wrap">
          ${buildBookingsTableHtml(filtered)}
        </div>
      </div>
    `;
  }

  /* ==================== TAB 3: STUDIO DESIGNS & IMAGE UPLOADER ==================== */
  function buildDesignsHtml() {
    const esc = RS.ui.escapeHtml;
    const storageHint = useSheets()
      ? `<strong>Google Drive + Sheets Sync Active:</strong> Uploading a photo saves it to your Google Drive folder (<code>Ruang Raya Studio Photos</code>) and publishes the link to your Google Sheet so all visitors see it immediately. You can also paste any image URL or <code>assets/design-1.jpg</code>.`
      : `<strong>Adding Studio Photos Later:</strong> Upload photos directly below for local preview, connect Google Sheets in <code>js/sheets-config.js</code> for live cloud uploads, or commit photos into <code>assets/</code> and paste e.g. <code>assets/design-1.jpg</code>.`;

    return `
      <div class="admin-card" style="background:var(--accent-soft); border-color:rgba(184,147,86,0.35);">
        <p style="margin:0; font-size:13.5px; color:var(--primary);">${storageHint}</p>
      </div>

      <div class="admin-designs-grid">
        ${RS.state.designs
          .map((d, idx) => {
            const hasImg = Boolean(d.coverImage && d.coverImage.trim());
            const gallery = Array.isArray(d.gallery) ? d.gallery : [];
            return `
              <form class="admin-card design-editor-form" data-design-index="${idx}">
                <div class="admin-card-header">
                  <h3>${esc(d.code)} — ${esc(d.name)}</h3>
                  <span class="status-badge ${hasImg ? "status-Confirmed" : "status-Pending"}">${hasImg ? "Photo Attached" : "Placeholder Active"}</span>
                </div>

                <div class="upload-preview-box">
                  ${
                    hasImg
                      ? `<img src="${esc(d.coverImage)}" alt="${esc(d.name)}" />`
                      : RS.ui.renderPlaceholderSvg(d)
                  }
                </div>

                <div class="upload-controls">
                  <label class="file-input-label">
                    Upload Cover Photo
                    <input type="file" accept="image/*" data-upload-cover="${idx}" />
                  </label>
                  <label class="btn btn-outline btn-sm" style="cursor:pointer;">
                    + Add Gallery Photo
                    <input type="file" accept="image/*" style="display:none;" data-upload-gallery="${idx}" />
                  </label>
                  ${
                    hasImg
                      ? `<button type="button" class="btn btn-danger btn-sm" data-remove-cover="${idx}">Remove Cover</button>`
                      : ""
                  }
                </div>

                ${
                  gallery.length
                    ? `<div style="margin-bottom:14px;">
                        <span class="mini-label">Additional Gallery Angles (${gallery.length})</span>
                        <div class="gallery-thumbs">
                          ${gallery
                            .map(
                              (src, gIdx) => `
                            <div class="gallery-thumb">
                              <img src="${esc(src)}" alt="Gallery ${gIdx + 1}" />
                              <button type="button" data-remove-gallery="${idx}:${gIdx}" title="Remove photo">×</button>
                            </div>
                          `
                            )
                            .join("")}
                        </div>
                      </div>`
                    : ""
                }

                <div class="field">
                  <label>Cover Image URL or Local Path (Optional)</label>
                  <input type="text" name="coverImage" value="${esc((d.coverImage || "").startsWith("data:") ? "" : (d.coverImage || ""))}" placeholder="${(d.coverImage || "").startsWith("data:") ? "(Uploaded image stored — paste URL to replace)" : "e.g. assets/design-" + (idx + 1) + ".jpg or https://..."}" />
                </div>

                <div class="form-grid-2">
                  <div class="field">
                    <label>Design Name</label>
                    <input type="text" name="name" value="${esc(d.name)}" required />
                  </div>
                  <div class="field">
                    <label>Subtitle / Theme</label>
                    <input type="text" name="subtitle" value="${esc(d.subtitle)}" required />
                  </div>
                  <div class="field">
                    <label>Capacity</label>
                    <input type="text" name="capacity" value="${esc(d.capacity)}" />
                  </div>
                  <div class="field">
                    <label>Dimensions</label>
                    <input type="text" name="dimensions" value="${esc(d.dimensions)}" />
                  </div>
                </div>

                <div class="field">
                  <label>Lighting Mood</label>
                  <input type="text" name="lighting" value="${esc(d.lighting)}" />
                </div>

                <div class="field">
                  <label>Description (English)</label>
                  <textarea name="description" rows="3">${esc(d.description)}</textarea>
                </div>

                <div class="field">
                  <label>Description (Bahasa Melayu)</label>
                  <textarea name="descriptionBm" rows="2">${esc(d.descriptionBm || "")}</textarea>
                </div>

                <div class="field">
                  <label>Vibe Tags (comma separated)</label>
                  <input type="text" name="vibeTags" value="${esc((d.vibeTags || []).join(", "))}" />
                </div>

                <button type="submit" class="btn btn-primary btn-block">Save ${esc(d.code)} Changes</button>
              </form>
            `;
          })
          .join("")}
      </div>
    `;
  }

  /* ==================== TAB 4: PACKAGES & ADD-ONS ==================== */
  function buildPackagesHtml() {
    const esc = RS.ui.escapeHtml;
    const curr = RS.state.settings.currency;

    return `
      <div class="admin-card">
        <div class="admin-card-header">
          <h3>Session Packages</h3>
          <button type="button" class="btn btn-primary btn-sm" id="addNewPackageBtn">+ Add Package</button>
        </div>

        <div class="admin-packages-grid">
          ${RS.state.packages
            .map(
              (pkg, idx) => `
            <form class="admin-card package-editor-form" data-pkg-index="${idx}" style="margin-bottom:0; background:var(--surface-soft);">
              <div class="form-grid-2">
                <div class="field">
                  <label>Package Name</label>
                  <input type="text" name="name" value="${esc(pkg.name)}" required />
                </div>
                <div class="field">
                  <label>Price (${esc(curr)})</label>
                  <input type="number" name="price" value="${esc(pkg.price)}" min="0" required />
                </div>
                <div class="field">
                  <label>Duration</label>
                  <input type="text" name="duration" value="${esc(pkg.duration)}" required />
                </div>
                <div class="field">
                  <label>Included Max Pax</label>
                  <input type="number" name="maxPax" value="${esc(pkg.maxPax)}" min="1" required />
                </div>
              </div>
              <div class="field">
                <label>Features (one per line)</label>
                <textarea name="features" rows="4">${esc((pkg.features || []).join("\n"))}</textarea>
              </div>
              <label style="display:flex; align-items:center; gap:8px; font-size:13px; margin-bottom:14px;">
                <input type="checkbox" name="popular" ${pkg.popular ? "checked" : ""} /> Highlight as "Most Popular"
              </label>
              <div style="display:flex; gap:8px;">
                <button type="submit" class="btn btn-primary btn-sm" style="flex:1;">Save Package</button>
                ${
                  RS.state.packages.length > 1
                    ? `<button type="button" class="btn btn-danger btn-sm" data-delete-pkg="${idx}">Delete</button>`
                    : ""
                }
              </div>
            </form>
          `
            )
            .join("")}
        </div>
      </div>

      <div class="admin-card">
        <div class="admin-card-header">
          <h3>Optional Add-ons</h3>
          <button type="button" class="btn btn-outline btn-sm" id="addNewAddonBtn">+ Add Add-on</button>
        </div>
        <div class="table-wrap">
          <table class="admin-table">
            <thead>
              <tr><th>Add-on Name</th><th>Description</th><th>Price (${esc(curr)})</th><th>Actions</th></tr>
            </thead>
            <tbody>
              ${RS.state.addons
                .map(
                  (a, i) => `
                <tr>
                  <td><input type="text" value="${esc(a.name)}" data-addon-field="${i}:name" style="width:100%; padding:6px 8px; border:1px solid var(--border-strong); border-radius:7px;" /></td>
                  <td><input type="text" value="${esc(a.desc)}" data-addon-field="${i}:desc" style="width:100%; padding:6px 8px; border:1px solid var(--border-strong); border-radius:7px;" /></td>
                  <td><input type="number" value="${esc(a.price)}" data-addon-field="${i}:price" style="width:90px; padding:6px 8px; border:1px solid var(--border-strong); border-radius:7px;" /></td>
                  <td><button type="button" class="icon-pill-btn danger" data-delete-addon="${i}">Delete</button></td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  /* ==================== TAB 5: BLOCKED DATES & TIME SLOTS ==================== */
  function buildScheduleHtml() {
    const esc = RS.ui.escapeHtml;
    const blocked = [...RS.state.blockedDates].sort();
    const slots = RS.state.settings.timeSlots;
    const startMonth = RS.state.settings.bookingStartMonth || "";
    const endMonth = RS.state.settings.bookingEndMonth || "";
    const activeWindow = RS.storage.getBookingWindowLabel("en");

    return `
      <form class="admin-card" id="adminBookingWindowForm">
        <div class="admin-card-header">
          <h3>Allowed Booking Months (From – To)</h3>
          <span class="status-badge ${activeWindow ? "status-Confirmed" : "status-Pending"}">${activeWindow ? esc(activeWindow) : "All Upcoming Months Open"}</span>
        </div>
        <p style="font-size:13.5px; color:var(--ink-secondary); margin-top:0;">
          Restrict customers so they can only book within specific months (for example, <strong>March 2026 to April 2026</strong>). Leave both blank to allow any upcoming month.
        </p>
        <div class="form-grid-2" style="max-width:540px; margin-bottom:14px;">
          <div class="field">
            <label for="bookingStartMonthInput">Start Month (From)</label>
            <input type="month" id="bookingStartMonthInput" name="bookingStartMonth" value="${esc(startMonth)}" />
          </div>
          <div class="field">
            <label for="bookingEndMonthInput">End Month (To)</label>
            <input type="month" id="bookingEndMonthInput" name="bookingEndMonth" value="${esc(endMonth)}" />
          </div>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:8px;">
          <button type="submit" class="btn btn-primary btn-sm">Save Booking Months</button>
          ${
            startMonth || endMonth
              ? `<button type="button" class="btn btn-outline btn-sm" id="clearBookingWindowBtn">Clear Limit (Allow All Months)</button>`
              : ""
          }
        </div>
      </form>

      <div class="admin-card">
        <div class="admin-card-header">
          <h3>Block Studio Dates (Holidays / Closed Days)</h3>
        </div>
        <p style="font-size:13.5px; color:var(--ink-secondary); margin-top:0;">
          Blocked dates are immediately greyed out on the customer booking calendar so no slots can be booked.
        </p>
        <div style="display:flex; flex-wrap:wrap; gap:10px; max-width:440px;">
          <input type="date" id="blockDateInput" style="flex:1; padding:10px 12px; border:1px solid var(--border-strong); border-radius:9px;" />
          <button type="button" class="btn btn-primary btn-sm" id="addBlockedDateBtn">Block Date</button>
        </div>
        <div class="blocked-chips">
          ${
            blocked.length
              ? blocked
                  .map(
                    (dt) => `
                <span class="blocked-chip">
                  ${esc(RS.storage.formatDisplayDate(dt, "en"))} (${esc(dt)})
                  <button type="button" data-unblock-date="${esc(dt)}" aria-label="Unblock">×</button>
                </span>
              `
                  )
                  .join("")
              : `<span style="font-size:13px; color:var(--ink-muted);">No dates are currently blocked.</span>`
          }
        </div>
      </div>

      <div class="admin-card">
        <div class="admin-card-header">
          <h3>Daily Bookable Time Slots</h3>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:10px; max-width:440px; margin-bottom:16px;">
          <input type="time" id="newSlotInput" value="19:00" style="flex:1; padding:10px 12px; border:1px solid var(--border-strong); border-radius:9px;" />
          <button type="button" class="btn btn-primary btn-sm" id="addTimeSlotBtn">+ Add Slot</button>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:8px;">
          ${slots
            .map(
              (sl) => `
            <span class="tag-pill" style="display:inline-flex; align-items:center; gap:8px; padding:7px 12px; font-size:13px;">
              ${esc(RS.storage.formatTime12h(sl))}
              <button type="button" data-remove-slot="${esc(sl)}" style="border:none; background:none; color:#a43737; font-weight:700;">×</button>
            </span>
          `
            )
            .join("")}
        </div>
      </div>
    `;
  }

  /* ==================== TAB 6: SETTINGS & BACKUP ==================== */
  function buildSettingsHtml() {
    const s = RS.state.settings;
    const esc = RS.ui.escapeHtml;

    return `
      <form class="admin-card" id="adminSettingsForm">
        <div class="admin-card-header">
          <h3>Studio Profile &amp; WhatsApp Configuration</h3>
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label>Studio Name</label>
            <input type="text" name="studioName" value="${esc(s.studioName)}" required />
          </div>
          <div class="field">
            <label>Tagline</label>
            <input type="text" name="tagline" value="${esc(s.tagline)}" />
          </div>
          <div class="field">
            <label>Hero Season Badge</label>
            <input type="text" name="seasonLabel" value="${esc(s.seasonLabel)}" />
          </div>
          <div class="field">
            <label>WhatsApp Number (Country code, no +)</label>
            <input type="text" name="whatsappNumber" value="${esc(s.whatsappNumber)}" placeholder="60123456789" required />
          </div>
          <div class="field">
            <label>Display Phone</label>
            <input type="text" name="displayPhone" value="${esc(s.displayPhone)}" />
          </div>
          <div class="field">
            <label>Instagram Handle</label>
            <input type="text" name="instagram" value="${esc(s.instagram)}" />
          </div>
          <div class="field">
            <label>Operating Hours</label>
            <input type="text" name="operatingHours" value="${esc(s.operatingHours)}" />
          </div>
          <div class="field">
            <label>Currency Symbol</label>
            <input type="text" name="currency" value="${esc(s.currency)}" />
          </div>
          <div class="field">
            <label>Booking Deposit (%)</label>
            <input type="number" name="depositPercent" value="${esc(s.depositPercent)}" min="0" max="100" />
          </div>
          <div class="field">
            <label>Extra Pax Fee (${esc(s.currency)} / person)</label>
            <input type="number" name="extraPaxFee" value="${esc(s.extraPaxFee)}" min="0" />
          </div>
        </div>
        <div class="field">
          <label>Studio Address</label>
          <input type="text" name="address" value="${esc(s.address)}" />
        </div>
        <div class="field">
          <label>${useSheets() ? "Change Admin Passcode (Leave blank to keep current)" : "Admin Passcode"}</label>
          <input type="text" name="adminPasscode" value="${useSheets() ? "" : esc(s.adminPasscode)}" placeholder="${useSheets() ? "Enter new passcode (min 4 chars)" : "Enter passcode"}" ${useSheets() ? "" : "required"} />
          <small class="field-hint">${useSheets() ? "Stored securely in your Google Apps Script Properties (never exposed to public visitors)." : "Used when running in Local Demo Mode."}</small>
        </div>
        <button type="submit" class="btn btn-primary">Save Settings</button>
      </form>

      <div class="admin-card">
        <div class="admin-card-header">
          <h3>Google Sheets Connection &amp; Backup</h3>
          <span class="status-badge ${useSheets() ? "status-Confirmed" : "status-Pending"}">${useSheets() ? "Google Sheets Live" : "Local Demo Mode"}</span>
        </div>
        <p style="font-size:13.5px; color:var(--ink-secondary); margin-top:0;">
          ${
            useSheets()
              ? "All customer bookings are saved directly to your Google Sheet (<code>Bookings</code> tab), studio settings/designs sync with the <code>StudioConfig</code> tab, and uploaded design photos are saved to your Google Drive folder."
              : "Currently saving in browser localStorage. To sync bookings, settings, and photos live with Google Sheets across all devices, paste your Google Apps Script Web App URL into <code>js/sheets-config.js</code>."
          }
        </p>
        <div style="display:flex; flex-wrap:wrap; gap:10px;">
          <button type="button" class="btn btn-outline btn-sm" id="backupExportJsonBtn">Export Full Backup (.json)</button>
          <label class="btn btn-outline btn-sm" style="cursor:pointer;">
            Import Config Backup (.json)
            <input type="file" accept="application/json" id="backupImportJsonInput" style="display:none;" />
          </label>
          ${!useSheets() ? `<button type="button" class="btn btn-danger btn-sm" id="resetDemoDataBtn">Reset to Demo Data</button>` : ""}
        </div>
      </div>
    `;
  }

  /* ==================== ADD / EDIT BOOKING MODAL ==================== */
  function openBookingEditor(bookingId) {
    const isEdit = Boolean(bookingId);
    const existing = isEdit ? RS.state.bookings.find((b) => b.id === bookingId) : null;

    document.getElementById("adminBookingModalTitle").textContent = isEdit
      ? `Edit Booking (${existing.id})`
      : "Create New Booking";

    const designSelect = document.getElementById("abDesign");
    designSelect.innerHTML =
      RS.state.designs.map((d) => `<option value="${RS.ui.escapeHtml(d.id)}">${RS.ui.escapeHtml(d.name)} (${RS.ui.escapeHtml(d.code)})</option>`).join("") +
      `<option value="both">Both Studio Sets</option>`;

    const pkgSelect = document.getElementById("abPackage");
    pkgSelect.innerHTML = RS.state.packages
      .map((p) => `<option value="${RS.ui.escapeHtml(p.id)}">${RS.ui.escapeHtml(p.name)} (${RS.state.settings.currency}${p.price})</option>`)
      .join("");

    const timeSelect = document.getElementById("abTime");
    timeSelect.innerHTML = RS.state.settings.timeSlots
      .map((sl) => `<option value="${RS.ui.escapeHtml(sl)}">${RS.ui.escapeHtml(RS.storage.formatTime12h(sl))}</option>`)
      .join("");

    if (existing) {
      document.getElementById("abId").value = existing.id;
      document.getElementById("abName").value = existing.customerName;
      document.getElementById("abPhone").value = existing.phone;
      document.getElementById("abEmail").value = existing.email || "";
      document.getElementById("abPax").value = existing.pax;
      designSelect.value = existing.designId;
      pkgSelect.value = existing.packageId;
      document.getElementById("abDate").value = existing.date;
      timeSelect.value = existing.timeSlot;
      document.getElementById("abStatus").value = existing.status;
      document.getElementById("abPayment").value = existing.paymentStatus;
      document.getElementById("abTotal").value = existing.totalPrice;
      document.getElementById("abDeposit").value = existing.depositAmount;
      document.getElementById("abNotes").value = existing.notes || "";
    } else {
      const defPricing = RS.storage.calculatePricing({
        designId: RS.state.designs[0].id,
        packageId: RS.state.packages[0].id,
        pax: 4,
        addonIds: []
      });
      document.getElementById("abId").value = "";
      document.getElementById("abName").value = "";
      document.getElementById("abPhone").value = "";
      document.getElementById("abEmail").value = "";
      document.getElementById("abPax").value = 4;
      designSelect.value = RS.state.designs[0].id;
      pkgSelect.value = RS.state.packages[0].id;
      document.getElementById("abDate").value = RS.storage.formatDateISO(new Date());
      timeSelect.value = RS.state.settings.timeSlots[0];
      document.getElementById("abStatus").value = "Confirmed";
      document.getElementById("abPayment").value = "Deposit Paid";
      document.getElementById("abTotal").value = defPricing.total;
      document.getElementById("abDeposit").value = defPricing.deposit;
      document.getElementById("abNotes").value = "";
    }

    RS.ui.openModal("adminBookingModal");
  }

  function autoRecalcAdminBookingPrice() {
    const pricing = RS.storage.calculatePricing({
      designId: document.getElementById("abDesign").value,
      packageId: document.getElementById("abPackage").value,
      pax: Number(document.getElementById("abPax").value) || 1,
      addonIds: []
    });
    document.getElementById("abTotal").value = pricing.total;
    document.getElementById("abDeposit").value = pricing.deposit;
  }

  /* ==================== EVENT BINDINGS ==================== */
  function bindAdminEvents() {
    document.getElementById("openAdminBtn")?.addEventListener("click", openAdminEntry);
    document.getElementById("mobileAdminBtn")?.addEventListener("click", openAdminEntry);
    document.getElementById("footerAdminBtn")?.addEventListener("click", openAdminEntry);

    if (window.location.hash === "#admin") {
      setTimeout(openAdminEntry, 150);
    }

    // Admin Login Submit (Google Sheets Passcode OR Local Demo Passcode)
    document.getElementById("adminLoginForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const errEl = document.getElementById("adminLoginError");
      const btn = document.getElementById("adminLoginSubmitBtn");
      const entered = document.getElementById("adminPassInput").value.trim();
      errEl.hidden = true;

      if (useSheets()) {
        btn.disabled = true;
        btn.textContent = "Connecting to Google Sheets...";
        try {
          const data = await RS.sheets.loginAdmin(entered, RS.state);
          RS.ui.closeModal("adminLoginModal");
          await showAdminOverlay(data);
          RS.ui.showToast("Connected to Google Sheets Admin");
        } catch (err) {
          errEl.textContent = err.message || "Incorrect passcode or connection error.";
          errEl.hidden = false;
        } finally {
          btn.disabled = false;
          btn.textContent = "Unlock Dashboard";
        }
      } else {
        if (entered === RS.state.settings.adminPasscode) {
          setLocalAuthed(true);
          RS.ui.closeModal("adminLoginModal");
          await showAdminOverlay();
          RS.ui.showToast("Signed in to Admin Dashboard");
        } else {
          errEl.textContent = "Incorrect passcode. Please try again.";
          errEl.hidden = false;
        }
      }
    });

    // Sidebar Tabs
    document.getElementById("adminNav")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-tab]");
      if (!btn) return;
      activeTab = btn.getAttribute("data-tab");
      renderAdmin();
    });

    // Exit / Logout / Topbar actions
    const doAdminLogout = () => {
      if (useSheets()) {
        RS.sheets.signOutAdmin();
        RS.state.adminLoaded = false;
      } else {
        setLocalAuthed(false);
      }
      hideAdminOverlay();
      RS.ui.showToast("Admin session locked");
    };
    document.getElementById("adminExitBtn")?.addEventListener("click", hideAdminOverlay);
    document.getElementById("adminExitMobileBtn")?.addEventListener("click", hideAdminOverlay);
    document.getElementById("adminLogoutBtn")?.addEventListener("click", doAdminLogout);
    document.getElementById("adminLogoutMobileBtn")?.addEventListener("click", doAdminLogout);
    document.getElementById("adminQuickNewBookingBtn")?.addEventListener("click", () => openBookingEditor(null));
    document.getElementById("adminExportCsvBtn")?.addEventListener("click", () => {
      RS.storage.exportBookingsCSV();
      RS.ui.showToast("Bookings exported to CSV");
    });

    // Booking Add/Edit Modal price helper & submit
    ["abDesign", "abPackage", "abPax"].forEach((id) => {
      document.getElementById(id)?.addEventListener("change", autoRecalcAdminBookingPrice);
    });

    document.getElementById("adminBookingForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const id = document.getElementById("abId").value;
      const submitBtn = e.target.querySelector('button[type="submit"]');
      const payload = {
        id: id || RS.storage.generateBookingId(),
        customerName: document.getElementById("abName").value.trim(),
        phone: RS.storage.sanitizePhone(document.getElementById("abPhone").value.trim()),
        email: document.getElementById("abEmail").value.trim(),
        pax: Number(document.getElementById("abPax").value) || 1,
        designId: document.getElementById("abDesign").value,
        packageId: document.getElementById("abPackage").value,
        date: document.getElementById("abDate").value,
        timeSlot: document.getElementById("abTime").value,
        status: document.getElementById("abStatus").value,
        paymentStatus: document.getElementById("abPayment").value,
        totalPrice: Number(document.getElementById("abTotal").value) || 0,
        depositAmount: Number(document.getElementById("abDeposit").value) || 0,
        notes: document.getElementById("abNotes").value.trim()
      };

      submitBtn.disabled = true;
      submitBtn.textContent = "Saving to Sheet...";

      try {
        if (id) {
          const idx = RS.state.bookings.findIndex((b) => b.id === id);
          const merged = idx !== -1 ? Object.assign({}, RS.state.bookings[idx], payload) : payload;
          if (useSheets()) {
            await RS.sheets.adminUpdateBooking(merged);
          }
          if (idx !== -1) RS.state.bookings[idx] = merged;
          RS.ui.showToast(`Updated booking ${id}`);
        } else {
          payload.addons = [];
          payload.createdAt = new Date().toISOString();
          if (useSheets()) {
            await RS.sheets.adminCreateBooking(payload);
          }
          RS.state.bookings.unshift(payload);
          RS.ui.showToast(`Created booking ${payload.id}`);
        }

        if (useSheets()) syncBookedSlotsFromBookings();
        else RS.storage.saveState(RS.state);

        RS.ui.closeModal("adminBookingModal");
        renderAdmin();
        RS.ui.refreshPublicUI();
      } catch (err) {
        console.error("Save booking error:", err);
        RS.ui.showToast("Could not save booking: " + (err.message || "error"));
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Save Booking";
      }
    });

    // Delegated clicks inside #adminTabContent
    const contentEl = document.getElementById("adminTabContent");

    contentEl?.addEventListener("click", async (e) => {
      const target = e.target;

      const jumpBtn = target.closest("[data-jump-tab]");
      if (jumpBtn) {
        activeTab = jumpBtn.getAttribute("data-jump-tab");
        renderAdmin();
        return;
      }

      if (target.id === "adminRefreshBookingsBtn" && useSheets()) {
        RS.ui.showToast("Syncing with Google Sheets...");
        try {
          await RS.storage.syncAdminFromCloud();
          renderAdmin();
          RS.ui.showToast("Synced latest data from Google Sheets");
        } catch (err) {
          RS.ui.showToast("Sync failed: " + (err.message || "error"));
        }
        return;
      }

      const quickStatusBtn = target.closest("[data-quick-status]");
      if (quickStatusBtn) {
        const bid = quickStatusBtn.getAttribute("data-quick-status");
        const nextSt = quickStatusBtn.getAttribute("data-new-status");
        const found = RS.state.bookings.find((b) => b.id === bid);
        if (found) {
          const prevStatus = found.status;
          const prevPay = found.paymentStatus;
          found.status = nextSt;
          if (nextSt === "Confirmed" && found.paymentStatus === "Unpaid") {
            found.paymentStatus = "Deposit Paid";
          }
          try {
            if (useSheets()) {
              await RS.sheets.adminUpdateBooking(found);
              syncBookedSlotsFromBookings();
            } else {
              RS.storage.saveState(RS.state);
            }
            renderAdmin();
            RS.ui.refreshPublicUI();
            RS.ui.showToast(`Booking ${bid} marked ${nextSt}`);
          } catch (err) {
            found.status = prevStatus;
            found.paymentStatus = prevPay;
            RS.ui.showToast("Could not update status: " + (err.message || "error"));
          }
        }
        return;
      }

      const editBtn = target.closest("[data-edit-booking]");
      if (editBtn) {
        openBookingEditor(editBtn.getAttribute("data-edit-booking"));
        return;
      }

      const delBtn = target.closest("[data-delete-booking]");
      if (delBtn) {
        const bid = delBtn.getAttribute("data-delete-booking");
        if (window.confirm(`Delete booking ${bid} from Google Sheets? This will free up its time slot.`)) {
          try {
            if (useSheets()) {
              await RS.sheets.adminDeleteBooking(bid);
            }
            RS.state.bookings = RS.state.bookings.filter((b) => b.id !== bid);
            if (useSheets()) syncBookedSlotsFromBookings();
            else RS.storage.saveState(RS.state);
            renderAdmin();
            RS.ui.refreshPublicUI();
            RS.ui.showToast(`Deleted booking ${bid}`);
          } catch (err) {
            RS.ui.showToast("Could not delete booking: " + (err.message || "error"));
          }
        }
        return;
      }

      const removeCoverBtn = target.closest("[data-remove-cover]");
      if (removeCoverBtn) {
        const idx = Number(removeCoverBtn.getAttribute("data-remove-cover"));
        RS.state.designs[idx].coverImage = "";
        await saveConfigAndRefresh("Cover photo removed — reverted to architectural preview");
        return;
      }

      const removeGalBtn = target.closest("[data-remove-gallery]");
      if (removeGalBtn) {
        const [dIdx, gIdx] = removeGalBtn.getAttribute("data-remove-gallery").split(":").map(Number);
        RS.state.designs[dIdx].gallery.splice(gIdx, 1);
        await saveConfigAndRefresh("Gallery photo removed");
        return;
      }

      if (target.id === "addNewPackageBtn") {
        RS.state.packages.push({
          id: "pkg-" + Date.now(),
          name: "New Raya Package",
          nameBm: "Pakej Raya Baru",
          duration: "45 mins",
          price: 229,
          maxPax: 6,
          editedPhotos: "20 edited photos",
          popular: false,
          features: ["1 studio design set", "20 edited high-res photos", "48-hour online gallery"]
        });
        await saveConfigAndRefresh("New package added");
        return;
      }

      const delPkgBtn = target.closest("[data-delete-pkg]");
      if (delPkgBtn) {
        const idx = Number(delPkgBtn.getAttribute("data-delete-pkg"));
        if (window.confirm("Delete this package?")) {
          RS.state.packages.splice(idx, 1);
          await saveConfigAndRefresh("Package deleted");
        }
        return;
      }

      if (target.id === "addNewAddonBtn") {
        RS.state.addons.push({
          id: "addon-" + Date.now(),
          name: "New Add-on",
          price: 40,
          desc: "Short add-on description"
        });
        await saveConfigAndRefresh("Add-on created");
        return;
      }
      const delAddonBtn = target.closest("[data-delete-addon]");
      if (delAddonBtn) {
        const idx = Number(delAddonBtn.getAttribute("data-delete-addon"));
        RS.state.addons.splice(idx, 1);
        await saveConfigAndRefresh("Add-on removed");
        return;
      }

      if (target.id === "clearBookingWindowBtn") {
        RS.state.settings.bookingStartMonth = "";
        RS.state.settings.bookingEndMonth = "";
        await saveConfigAndRefresh("Booking month limit cleared — all upcoming months open");
        return;
      }

      if (target.id === "addBlockedDateBtn") {
        const dt = document.getElementById("blockDateInput").value;
        if (!dt) return;
        if (!RS.state.blockedDates.includes(dt)) {
          RS.state.blockedDates.push(dt);
          await saveConfigAndRefresh(`Blocked ${dt}`);
        }
        return;
      }
      const unblockBtn = target.closest("[data-unblock-date]");
      if (unblockBtn) {
        const dt = unblockBtn.getAttribute("data-unblock-date");
        RS.state.blockedDates = RS.state.blockedDates.filter((x) => x !== dt);
        await saveConfigAndRefresh(`Unblocked ${dt}`);
        return;
      }

      if (target.id === "addTimeSlotBtn") {
        const val = document.getElementById("newSlotInput").value;
        if (val && !RS.state.settings.timeSlots.includes(val)) {
          RS.state.settings.timeSlots.push(val);
          RS.state.settings.timeSlots.sort();
          await saveConfigAndRefresh(`Added time slot ${RS.storage.formatTime12h(val)}`);
        }
        return;
      }
      const remSlotBtn = target.closest("[data-remove-slot]");
      if (remSlotBtn) {
        const sl = remSlotBtn.getAttribute("data-remove-slot");
        if (RS.state.settings.timeSlots.length <= 1) return;
        RS.state.settings.timeSlots = RS.state.settings.timeSlots.filter((x) => x !== sl);
        await saveConfigAndRefresh(`Removed slot ${RS.storage.formatTime12h(sl)}`);
        return;
      }

      if (target.id === "backupExportJsonBtn") {
        RS.storage.exportFullBackupJSON();
        RS.ui.showToast("Backup JSON downloaded");
        return;
      }
      if (target.id === "resetDemoDataBtn") {
        if (window.confirm("Reset all local bookings, designs, and settings back to demo defaults?")) {
          RS.storage.resetState();
          renderAdmin();
          RS.ui.refreshPublicUI();
          RS.ui.showToast("Studio reset to default demo data");
        }
        return;
      }
    });

    // Delegated inputs inside #adminTabContent
    contentEl?.addEventListener("input", (e) => {
      if (e.target.id === "adminBookingSearch") {
        bookingSearch = e.target.value;
        const wrap = contentEl.querySelector(".table-wrap");
        if (wrap) {
          const filtered = RS.state.bookings.filter((b) => {
            if (bookingStatusFilter !== "All" && b.status !== bookingStatusFilter) return false;
            if (bookingDesignFilter !== "All" && b.designId !== bookingDesignFilter) return false;
            if (bookingSearch.trim()) {
              const q = bookingSearch.trim().toLowerCase();
              const hay = `${b.id} ${b.customerName} ${b.phone} ${b.email || ""} ${b.date} ${b.notes || ""}`.toLowerCase();
              if (!hay.includes(q)) return false;
            }
            return true;
          });
          wrap.innerHTML = buildBookingsTableHtml(filtered);
        }
      }
    });

    contentEl?.addEventListener("change", async (e) => {
      const target = e.target;

      if (target.id === "adminStatusFilter") {
        bookingStatusFilter = target.value;
        renderAdmin();
        return;
      }
      if (target.id === "adminDesignFilter") {
        bookingDesignFilter = target.value;
        renderAdmin();
        return;
      }

      if (target.hasAttribute("data-addon-field")) {
        const [idxStr, field] = target.getAttribute("data-addon-field").split(":");
        const idx = Number(idxStr);
        RS.state.addons[idx][field] = field === "price" ? Number(target.value) || 0 : target.value;
        await saveConfigAndRefresh("Add-on updated");
        return;
      }

      // Cover image file upload (Google Drive OR Local Compressed DataURL)
      if (target.hasAttribute("data-upload-cover") && target.files[0]) {
        const idx = Number(target.getAttribute("data-upload-cover"));
        const design = RS.state.designs[idx];
        RS.ui.showToast(useSheets() ? "Uploading photo to Google Drive..." : "Compressing photo...");
        try {
          if (useSheets()) {
            const publicUrl = await RS.sheets.uploadDesignImage(target.files[0], design.id);
            design.coverImage = publicUrl;
            await saveConfigAndRefresh(`Cover photo published to ${design.name}!`);
          } else {
            const dataUrl = await RS.storage.compressImageFile(target.files[0], 1200, 0.82);
            design.coverImage = dataUrl;
            const ok = RS.storage.saveState(RS.state);
            if (!ok) {
              RS.ui.showToast("Photo is too large for browser storage. Try a smaller image or connect Google Sheets.");
            } else {
              renderAdmin();
              RS.ui.refreshPublicUI();
              RS.ui.showToast(`Cover photo attached to ${design.name}!`);
            }
          }
        } catch (err) {
          console.error("Cover upload error:", err);
          RS.ui.showToast("Could not upload photo: " + (err.message || "check permissions"));
        }
        return;
      }

      // Gallery photo upload
      if (target.hasAttribute("data-upload-gallery") && target.files[0]) {
        const idx = Number(target.getAttribute("data-upload-gallery"));
        const design = RS.state.designs[idx];
        RS.ui.showToast(useSheets() ? "Uploading gallery photo to Google Drive..." : "Compressing photo...");
        try {
          if (!Array.isArray(design.gallery)) design.gallery = [];
          if (useSheets()) {
            const publicUrl = await RS.sheets.uploadDesignImage(target.files[0], design.id);
            design.gallery.push(publicUrl);
            await saveConfigAndRefresh("Gallery photo published!");
          } else {
            const dataUrl = await RS.storage.compressImageFile(target.files[0], 1000, 0.8);
            design.gallery.push(dataUrl);
            const ok = RS.storage.saveState(RS.state);
            if (!ok) {
              design.gallery.pop();
              RS.ui.showToast("Storage limit reached. Connect Google Sheets or use assets/ folder.");
            } else {
              renderAdmin();
              RS.ui.refreshPublicUI();
              RS.ui.showToast("Gallery angle added!");
            }
          }
        } catch (err) {
          console.error("Gallery upload error:", err);
          RS.ui.showToast("Could not upload gallery photo: " + (err.message || "error"));
        }
        return;
      }

      // JSON backup import
      if (target.id === "backupImportJsonInput" && target.files[0]) {
        const reader = new FileReader();
        reader.onload = async (ev) => {
          try {
            const imported = JSON.parse(ev.target.result);
            if (!imported.settings || !Array.isArray(imported.designs)) {
              throw new Error("Invalid backup structure");
            }
            RS.state.settings = Object.assign({}, RS.state.settings, imported.settings);
            RS.state.designs = imported.designs;
            if (Array.isArray(imported.packages)) RS.state.packages = imported.packages;
            if (Array.isArray(imported.addons)) RS.state.addons = imported.addons;
            if (Array.isArray(imported.blockedDates)) RS.state.blockedDates = imported.blockedDates;
            if (!useSheets() && Array.isArray(imported.bookings)) {
              RS.state.bookings = imported.bookings;
            }
            await saveConfigAndRefresh("Studio configuration restored!");
          } catch (_) {
            RS.ui.showToast("Invalid backup JSON file.");
          }
        };
        reader.readAsText(target.files[0]);
      }
    });

    // Delegated form submissions inside #adminTabContent
    contentEl?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const form = e.target;

      if (form.classList.contains("design-editor-form")) {
        const idx = Number(form.getAttribute("data-design-index"));
        const d = RS.state.designs[idx];
        const fd = new FormData(form);
        d.name = String(fd.get("name") || "").trim();
        d.subtitle = String(fd.get("subtitle") || "").trim();
        d.capacity = String(fd.get("capacity") || "").trim();
        d.dimensions = String(fd.get("dimensions") || "").trim();
        d.lighting = String(fd.get("lighting") || "").trim();
        d.description = String(fd.get("description") || "").trim();
        d.descriptionBm = String(fd.get("descriptionBm") || "").trim();
        d.vibeTags = String(fd.get("vibeTags") || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

        const urlVal = String(fd.get("coverImage") || "").trim();
        if (urlVal) {
          d.coverImage = urlVal;
        }

        await saveConfigAndRefresh(`Saved ${d.code} (${d.name})`);
        return;
      }

      if (form.classList.contains("package-editor-form")) {
        const idx = Number(form.getAttribute("data-pkg-index"));
        const fd = new FormData(form);
        const pkg = RS.state.packages[idx];
        pkg.name = String(fd.get("name") || "").trim();
        pkg.price = Number(fd.get("price")) || 0;
        pkg.duration = String(fd.get("duration") || "").trim();
        pkg.maxPax = Number(fd.get("maxPax")) || 4;
        pkg.features = String(fd.get("features") || "")
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean);
        pkg.popular = form.querySelector('input[name="popular"]').checked;

        await saveConfigAndRefresh(`Saved package "${pkg.name}"`);
        return;
      }

      if (form.id === "adminBookingWindowForm") {
        const fd = new FormData(form);
        const startM = String(fd.get("bookingStartMonth") || "").trim();
        const endM = String(fd.get("bookingEndMonth") || "").trim();

        if (startM && endM && endM < startM) {
          RS.ui.showToast("End Month cannot be earlier than Start Month.");
          return;
        }

        RS.state.settings.bookingStartMonth = startM;
        RS.state.settings.bookingEndMonth = endM;
        const label = RS.storage.getBookingWindowLabel("en");
        await saveConfigAndRefresh(
          label ? `Booking months saved: ${label}` : "Booking month limit cleared"
        );
        return;
      }

      if (form.id === "adminSettingsForm") {
        const fd = new FormData(form);
        const s = RS.state.settings;
        s.studioName = String(fd.get("studioName") || "").trim() || s.studioName;
        s.tagline = String(fd.get("tagline") || "").trim();
        s.seasonLabel = String(fd.get("seasonLabel") || "").trim();
        s.whatsappNumber = RS.storage.sanitizePhone(fd.get("whatsappNumber")) || s.whatsappNumber;
        s.displayPhone = String(fd.get("displayPhone") || "").trim();
        s.instagram = String(fd.get("instagram") || "").trim();
        s.operatingHours = String(fd.get("operatingHours") || "").trim();
        s.currency = String(fd.get("currency") || "RM").trim();
        s.depositPercent = Number(fd.get("depositPercent")) || 50;
        s.extraPaxFee = Number(fd.get("extraPaxFee")) || 0;
        s.address = String(fd.get("address") || "").trim();
        const newPass = String(fd.get("adminPasscode") || "").trim();
        if (!useSheets() && newPass) s.adminPasscode = newPass;

        await saveConfigAndRefresh("Studio settings saved!", useSheets() ? newPass : "");
      }
    });
  }

  document.addEventListener("DOMContentLoaded", bindAdminEvents);
})(window.RayaStudio);
