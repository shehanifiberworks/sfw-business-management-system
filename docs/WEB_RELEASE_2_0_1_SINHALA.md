# SFW 2.0.1 — Web Release (EXE Layout Parity)

මෙය Windows EXE 2.0.1 web source පදනම් කර සකස් කළ GitHub Pages upload-ready root folder එකයි.

- Main Sheet default screen zoom 95% (desktop). Zoom bar භාවිතයෙන් වෙනස් කළ හැක.
- Tracker විවෘත වූ විට Sheet preview පමණක් ඉඩට fit වෙන ආකාරය EXE සමඟ ගැළපේ. Quotation Details entry panel නොවෙනස්.
- Main Login prompt initialization සහ Payment Details, Worker Payments, Register pages සුරකින්න.
- Browser window fullscreen කිරීම user browser/window එකෙන් කළ යුතුයි; වෙබ් පිටුවෙන් OS fullscreen බලෙන් නොකරයි.
- Firebase/Cloud sync settings සහ localStorage names වෙනස් කර නැත.

## GitHub Pages
1. මුලින් දැනට ඇති Repository එකේ Backup එකක් ගන්න.
2. මේ Folder එකේ **ඇතුළත** files/folders (index.html, assets, docs, sw.js ආදිය) GitHub Repository එකේ root එකට upload/replace කරන්න. ZIP ගොනුව තනිවම upload කරන්න එපා.
3. Settings → Pages → main /(root) තෝරා deploy කරන්න. HTTPS URL එකෙන් app එක බලන්න.
4. කලින් සංස්කරණය පෙනෙන්නේ නම් පිටුව reload කරන්න; අවශ්‍ය නැතිව Clear Site Data නොකරන්න.

**පරීක්ෂා කළ දේ:** File/link presence, HTML script syntax, external JS syntax, ZIP integrity.
**තව පරීක්ෂා කළ යුතු දේ:** සැබෑ Browser Login, Preview/Tracker, Payment Details, Worker Payments, Register, Print සහ Cloud Sync.
