/* ==========================================================================
   RUANG RAYA STUDIO — Google Sheets Configuration
   ==========================================================================
   1. Open Google Sheets (https://sheets.new) -> Extensions -> Apps Script
   2. Paste the contents of `google-sheets/Code.gs` and Save
   3. Click Deploy -> New deployment -> Web app:
        - Execute as: Me
        - Who has access: Anyone
   4. Copy the Web App URL (ends with /exec) and paste it below.

   Leave empty ("") to run in Local Demo Mode (browser localStorage).
   ========================================================================== */

window.RayaStudio = window.RayaStudio || {};

window.RayaStudio.SHEETS_CONFIG = {
  scriptUrl: "https://script.google.com/macros/s/AKfycbwfKt0xs8bzyciRNUmLUrE1QuLhUf_UXJyTcJkquS1GzonY3GbojqfoJ3l4hZHrYDAHbA/exec"
};
