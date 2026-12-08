# SFW Payment Details — standalone tab + zoom update

- Main workspace Payment Details now opens `payment-details.html` in a new tab without closing the main app.
- Standalone page reuses the original same-origin SFW main document inside a full-screen frame, ensuring the existing PIN verification, quotation registry, receipt history, paid seals and A4 print logic remain shared. The standalone view opens the existing Payment Details module automatically once authenticated.
- Preview toolbar zoom: 50–175% of fit-to-pane size, with minus, plus and Fit reset. It affects preview only; printed A4 landscape pages stay unchanged.
- Dark/midnight blue SFW theme aligned with the main application.
- Close exits the separate tab; payment notifications are sent to the same-origin opener for updated main preview / job tracker.
- PWA cache updated to include the new HTML page.
- Existing worker-payments separate tab and default PIN 123456 preserved.

## Testing / limitations

Static JavaScript syntax and asset-link checks passed. A real browser interaction test was attempted, but the execution environment blocked localhost browser navigation. The app must be tested on HTTPS / localhost in the intended browser before deployment. Validate opening separate tab, PIN, paid update and seal, page zoom, A4 printing, main-page refresh and offline reload.

Opening standalone page from a different browser origin / local `file://` storage context may not share data with the main page. Use a single HTTPS origin or localhost for both pages.
