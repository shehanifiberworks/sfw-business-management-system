# SFW 2.0 — Folder structure

- `index.html`, `documents.html`, `worker-payments.html`: web entry pages (GitHub Pages root).
- `assets/images/`: all PNG/JPG/WEBP/ICO images, including delivery sheet and logos.
- `assets/js/`: app JavaScript and offline utilities. `assets/js/cloud/`: cloud connectors.
- `assets/css/`: application stylesheets.
- `docs/`: setup instructions, notices and license text.
- `sw.js`, `site.webmanifest`: kept at repository root for site-wide PWA scope.
- `robots.txt`, `_headers`: kept at root for deployment.

Deploy: upload the **contents** of this ZIP, not the ZIP itself, to the GitHub repository root; enable Pages main /(root). Keep the original deployment backed up before updating.

Note: A new service worker cache version forces the changed asset paths to be fetched after the new worker activates. Existing user document data stored in the browser is not intentionally touched.
