# Ruang Raya Studio — Minimalist Raya Studio Booking Website (GitHub Pages + Google Sheets)

A minimalist, modern Raya portrait studio booking website built with zero-dependency HTML, CSS, JavaScript, and **Google Sheets + Google Drive** (via Google Apps Script) — 100% free to host on **GitHub Pages**.

## Key Features
- **Full Google Sheets + Drive Sync**:
  - **`Bookings` tab**: Saves every customer reservation, prevents double-bookings across all devices, powers **Check My Booking**, and supports full Admin CRUD.
  - **`StudioConfig` tab**: Saves all edits made in the Admin Panel (studio designs, packages, add-ons, blocked dates, time slots, studio profile & WhatsApp number) so every visitor sees live updates immediately.
  - **Google Drive Photo Uploads**: Uploading Cover & Gallery photos for Design 01 & Design 02 in **Admin → Studio Sets & Photos** automatically saves them to a `Ruang Raya Studio Photos` folder in your Google Drive and publishes them live on the website.
- **2 Curated Studio Designs Showcase** (*Set 01: Seri Klasik* & *Set 02: Nusa Minimal*) with minimalist architectural SVG previews until photos are attached.
- **Interactive Online Booking Flow**: Live monthly availability calendar, real-time time-slot locking, pax stepper, optional add-ons, deposit calculator, printable booking confirmation slip, and one-click **Send via WhatsApp**.
- **WhatsApp Concierge & Contact**: Floating quick-chat drawer + quick-topic WhatsApp inquiry card.
- **Check My Booking**: Customers can look up their live booking status directly from your Google Sheet using their Reference ID or WhatsApp number.
- **Bilingual Switcher**: Instant toggle between **English (EN)** and **Bahasa Melayu (BM)**.
- **Full Admin Dashboard** *(Default passcode: `raya2026`, changeable in Admin → Settings)*:
  - KPI overview & studio set breakdown
  - Full Bookings CRUD (Search, Filter, Add, Edit, Confirm/Complete/Cancel, Direct Customer WhatsApp, Delete row from Sheet, Export CSV)
  - Edit both Studio Designs & upload Cover + Gallery photos
  - Manage Packages, Add-ons, Blocked Dates, Time Slots, and Studio Settings

---

## 3-Minute Google Sheets Setup Guide

### Step 1: Create a Google Sheet
1. Go to [https://sheets.new](https://sheets.new) to create a new blank Google Sheet (e.g. `Ruang Raya Studio`).
   *(No need to create tabs or column headers manually — the script creates and formats `Bookings` and `StudioConfig` automatically!)*

### Step 2: Add the Apps Script Backend
1. In your Google Sheet, click **Extensions → Apps Script**.
2. Delete any default code inside `Code.gs`.
3. Copy the entire contents of [`google-sheets/Code.gs`](google-sheets/Code.gs), paste it into the Apps Script editor, and press **Ctrl + S** (Save).

### Step 3: Deploy as a Web App
1. Click **Deploy → New deployment**.
2. Click the gear icon next to *Select type* and choose **Web app**.
3. Set:
   - **Description**: `Raya Studio Full API`
   - **Execute as**: `Me`
   - **Who has access**: `Anyone`
4. Click **Deploy** → **Authorize access** → pick your Google account → click **Advanced → Go to ... (unsafe) → Allow** *(standard Google prompt for your own personal Apps Script)*.
5. Copy the **Web app URL** (looks like `https://script.google.com/macros/s/AKfycb.../exec`).

### Step 4: Connect Your Website
1. Open [`js/sheets-config.js`](js/sheets-config.js) and paste your Web App URL:
   ```js
   window.RayaStudio.SHEETS_CONFIG = {
     scriptUrl: "https://script.google.com/macros/s/AKfycb.../exec"
   };
   ```
2. Push this folder to GitHub (`main` branch) and enable **Settings → Pages → GitHub Actions** (or **Deploy from a branch** → `main` → `/ (root)`).

### Step 5: First Admin Login
1. Open your live website, click **Admin**, and sign in with default passcode `raya2026`.
2. Go to **Settings** to change your Admin Passcode, WhatsApp Number, Studio Name, and Address, and upload Design 1 & Design 2 photos in **Studio Sets & Photos** whenever ready — everything saves live to your Google Sheet & Drive!

---

## Running Locally Without Google Sheets (Demo Mode)
If `scriptUrl` in `js/sheets-config.js` is left empty (`""`), the website runs cleanly in **Local Demo Mode** using browser `localStorage` (default Admin passcode: `raya2026`).
