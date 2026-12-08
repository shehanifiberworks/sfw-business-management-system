# SFW 2.0 — GitHub Pages සම්පූර්ණ Deployment (Step 62.11)

මෙම ZIP එකේ Step 62.9 සම්පූර්ණ Web App + Step 62.10 + Step 62.11 updates එකට එකතු කර තිබේ. මෙය Patch එකක් නොවේ. Web App එක ධාවනය කිරීමට අවශ්‍ය HTML, CSS, JS, Images, Icons, Cloud client සහ PWA files ඇතුළත් වේ.

## GitHub වෙත Upload කිරීම

1. පළමුව PC එකේ ක්‍රියා කරන App එකෙන් Export Backup File හා Worker Payments → Backup Payments ලබාගන්න. **Browser Site Data හෝ Cache Storage Clear නොකරන්න.**
2. GitHub repo: https://github.com/shehanifiberworks/sfw-business-management-system
3. ZIP Extract කරන්න. Extract කළ folder එක ඇතුළේ ../index.html, ../documents.html, ../worker-payments.html, sfw-*.js, sfw-*.css, image/ සහ cloud/ පෙනිය යුතුයි.
4. GitHub Repo එකේ main branch හි **Add file → Upload files** භාවිත කරන්න. ZIP එකම upload නොකර ZIP ඇතුළේ ඇති **සියලු files හා folders** repository root වෙත upload කරන්න. Browser මඟින් folders upload කර ගැනීමට නොහැකි නම් GitHub Desktop භාවිත කර extracted files copy/paste කර Commit + Push කරන්න.
5. Repo root එකේ **../index.html සමඟ image සහ cloud folders සහ ../assets/js/sfw-job-tracker.js, ../assets/js/sfw-worker-panel.js, ../assets/js/sfw-quotation-registry.js, ../assets/js/sfw-workspace.js** තිබෙන බව තහවුරු කරන්න. Files 5ක් හෝ 6ක් පමණක් ඇති repo එකක් app එක ධාවනය කිරීමට ප්‍රමාණවත් නැහැ.
6. Commit changes. GitHub Settings → Pages → Deploy from branch: main / (root) තහවුරු කර, https://shehanifiberworks.github.io/sfw-business-management-system/ විවෘත කරන්න.
7. PC එකේ පරණ site tabs වසා Chrome එකෙන් Ctrl+Shift+R කරන්න. පැරණි PWA cache නිසා තවම ගැටලුවක් ඇත්නම් F12 → Application → Service Workers → Unregister **පමණක්** කර Reload කරන්න. **Clear storage / Clear site data එපා:** saved browser data මැකෙන්න පුළුවන්.

## පරීක්ෂා කළ දේවල්

- ../index.html යොමු කරන සියලු JavaScript/CSS files ZIP තුළ තිබේ.
- ../sw.js offline precache කරන සියලු files ZIP තුළ තිබේ.
- JavaScript files සහ Inline Script blocks Node syntax පරීක්ෂණ සමත්.
- ZIP integrity පරීක්ෂණ සමත්.
- මෙහි browser navigation බාධාවක් නිසා සත්‍ය GitHub Pages end-to-end rendering test එක සිදු කර නැහැ.

## වැදගත්

මෙය source file restoration එකකි. Saved documents/worker payments browser storage/Google Sheets සමඟ සම්බන්ධ වී තිබේ; කිසිදු business data එකක් ZIP එක තුළ නොමැත. Local/Cloud data backup කිරීමට අමතක නොකරන්න. Old GitHub files deleted/overwritten වූවත් ඒවා Git history තුළ ගත හැකි අතර app-side browser records වෙනම වේ.
