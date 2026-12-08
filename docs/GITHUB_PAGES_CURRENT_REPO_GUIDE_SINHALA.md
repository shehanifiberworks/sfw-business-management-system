# SFW 2.0 — GitHub Pages deployment (appearance preserved)

## නිවැරදි නව Repository / URL
- Repository: https://github.com/shehanifiberworks/sfw-business-management-system
- GitHub Pages URL (Pages enabled නම්): https://shehanifiberworks.github.io/sfw-business-management-system/

## Upload උපදෙස්
1. Live Web App එකේ Quotation Backup සහ Worker Payments Backup ලබාගන්න. **Clear Site Data / Clear Storage කරන්න එපා.**
2. මෙම ZIP Extract කරන්න. **ZIP ගොනුව GitHub එකට තනි ගොනුවක් ලෙස දාන්න එපා.**
3. Extract කළ folder එක ඇතුළේ ඇති සියලුම files/folders **repository root** එකට upload කරන්න. `../index.html`, `../sw.js`, `cloud/`, `image/` එකම මට්ටමේ තිබිය යුතුයි.
4. Changes `main` branch එකට commit/push කරන්න.
5. Repository > Settings > Pages > Build and deployment > Source: Deploy from a branch > Branch: `main`, Folder: `/(root)` > Save. Pages deployment එක සාර්ථක වූ පසු ඉහත Pages URL විවෘත කරන්න.
6. Pages නොපෙනේ නම් Repository > Actions හි `pages build and deployment` workflow බලන්න. එහි error එක නිවැරදි කර නැතිව code නැවත upload නොකරන්න.
7. අලුත් build එක පරීක්ෂා කරන්නේ Hard Reload (Ctrl+Shift+R) මඟින්. Saved data ආරක්ෂා කිරීමට Browser Storage clear නොකරන්න.

## මෙම build එකේ සීමා කළ වෙනස්කම්
- `../index.html`: embedded Delivery Sheet Base64 image වෙනුවට identical bundled `../assets/images/Delivery Sheet.jpg` භාවිතය; `type` නැති buttons වලට `type=button`; visual CSS එලෙසම.
- `../index.html`, `../documents.html`: නව GitHub repository Pages URL එකට social preview meta links යාවත්කාලීන කළා.
- `../sw.js`: shell cache version update.
- `DEPLOY_README_SINHALA.md`: පැරණි repository URL නිවැරදි කළා.
- කලින් මාරු කළ Default Offline PIN `123456` සුරැකි ඇත. Existing device එකේ saved PIN එක වෙනස් නොවෙයි.

## සීමා සහ ආරක්ෂාව
- මේක GitHub Pages account settings ස්වයංක්‍රීයව activate කරන්නේ නැහැ. Pages / Actions status ඔබම බලන්න.
- Source code static/public නම් දුර්වල Offline PIN `123456` ආරක්ෂිත authentication ක්‍රමයක් නොවෙයි; භාවිතයට පෙර වෙනස් කරන්න.
- Firebase/Google Sheets authorizations සඳහා නව origin සහ server side access configuration වෙනම බලන්න.
- GitHub Secret Scanning alert එක තවම වෙනම review කළ යුතුයි.
- ZIP code checks කර ඇත; browser, EXE, APK end-to-end functional verification කර නැත.
