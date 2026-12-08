# SFW 2.0 — Step 62.12 — New GitHub Repository Setup

මෙය **Step 62.11 Complete Web App** + **Step 62.12 Payment Details Compact Layout Patch** එකතු කළ, වෙනම GitHub Repository එකක් සඳහා සකස් කළ Web/PWA Source Package එකයි.

## ලබාදී ඇති ZIP තුන

- **COMPLETE_Repository.zip**: Web App code + සියලු images/icons/assets එකම ZIP එකක. අලුත් Repository එකකට මෙය පමණක් Extract කර Upload කිරීම ප්‍රමාණවත්.
- **CODE_ONLY.zip**: HTML, JavaScript, CSS, Service Worker, Manifest, Cloud code සහ notices. Images ඇතුළත් නොවේ.
- **IMAGES_ONLY.zip**: සියලු image assets, logos, favicons, icons. මුල් folder paths නොවෙනස්ව පවතී.

**වෙන් වූ ZIP දෙක භාවිත කරනවා නම්:** දෙකම එකම folder එකට Extract කර, files එකට එකතු කිරීමෙන් පසු පමණක් GitHub වෙත Upload කරන්න. `image/` Folder එක සහ එහි assets අනිවාර්යයෙන්ම එලෙසම තබන්න. `image/` තුළ `html2pdf.bundle.min.js`, `qrcode-offline.js`, `tailwind.min.js` යන JavaScript files CODE_ONLY ZIP එකේ ඇති බව සැලකිල්ලට ගන්න.

## GitHub Pages නව Repository එකක් Deploy කිරීම

1. GitHub වෙත Sign In කර **New repository** සාදන්න. GitHub Pages සඳහා Public repository වීම පහසුම විකල්පයයි (ඔබගේ account plan අනුව වෙනස් විය හැකියි).
2. COMPLETE ZIP එක Extract කරන්න. ZIP ගොනුව **තනි file එකක් ලෙස Upload කරන්න එපා**.
3. `../index.html`, `../documents.html`, `../worker-payments.html`, `sfw-*.js`, `sfw-*.css`, `../sw.js`, `../site.webmanifest`, `cloud/`, `image/`, logo/icon files සහ අනෙකුත් අවශ්‍ය files **Repository Root** එකට Upload/Commit කරන්න. Subfolder upload සම්බන්ධ ගැටලු වලට GitHub Desktop හෝ git භාවිත කරන්න.
4. Repository → **Settings → Pages → Build and deployment → Deploy from a branch → main / (root)** තෝරා Save කරන්න.
5. නව URL සාමාන්‍යයෙන් `https://<username>.github.io/<repository-name>/index.html` ලෙස විවෘත කළ හැකියි.
6. පළමුව Desktop/Mobile තුළ Main Editor, Quotation & Invoice Register, Worker Payments, Payment Details, Print Preview සහ Saved Drafts පරීක්ෂා කරන්න.

## අවධානය යොමු කළ යුතු කරුණු

- **අලුත් Repository එකේ URL වෙනස් නම්** `../index.html` සහ `../documents.html` තුළ තිබෙන `og:url`, `og:image`, `twitter:image` වැනි Social Sharing meta URLs කලින් GitHub Pages domain එකට යොමුවී තිබිය හැකියි. ඒවා අලුත් URL එකට ගළපන්න (Main App logic වෙනස් නොකර). එය share previews සඳහා වැදගත්ය.
- Google Sheets/Firebase Cloud Login **නව Website Origin** සඳහා අවශ්‍ය authorized-domain/origin configuration වෙනම පරීක්ෂා කරන්න. පරණ website එකේ Browser LocalStorage, Saved Quotations හෝ Worker Payments **අලුත් domain/repository path එකට ස්වයංක්‍රීයව ගෙන යාමට සහතික නැහැ**. App එකේ **Export Backup File** සහ **Backup Payments** මුලින් ගන්න.
- නව Site එකට Upload කළ පසු **පරණ Browser Site Data / PWA Cache මකන්න එපා**. Backup ගොනු සුරක්ෂිතව තබාගන්න.
- මෙම package එකේ source code public repository එකකට upload කිරීමට පෙර ඔබගේ actual API endpoints/keys, company data, license හා source-sharing policy පරීක්ෂා කරන්න. Library credentials හෝ local user data ZIP එකට අමතරව එකතු කර නැත.
- Static app code එකෙන් Browser-stored data එකත් Cloud data එකත් 100% verified/live synchronized කියා උපකල්පනය කරන්න එපා.

## Source provenance & changed files

- Base: `SFW_Step62_11_GitHub_Pages_COMPLETE_Deployment.zip` (original 58 files)
- Applied patch: `SFW_Step62_12_Payment_Details_Compact_Layout_3_Files.zip`
- Changed **only three existing app files**: `../index.html`, `../assets/css/sfw-order-sheet.css`, `../sw.js`.
- ඉතිරි App Files 55ක් Base version එකට byte-for-byte සමානය.
- Acknowledgements: `LICENSE_APACHE-2.0.txt` සහ `THIRD_PARTY_NOTICES.txt` සුරැකි ඇත.

### File Counts
- App Files (including logo/assets): **58**
- Images/Icons: **20** (original paths preserved)
- Other App Code/Config Files: **38**
- This instruction file adds 1 documentation file (full bundle total 59).
