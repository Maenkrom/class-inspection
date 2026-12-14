# Class Inspection
Ημερολόγιο επιθεωρήσεων και εργασιών IT ανά αίθουσα — © 2026 Nikos Koukounas. Με επιφύλαξη παντός δικαιώματος (ν.2121/1993).

- `src/` εφαρμογή (HTML/CSS/JS), `build.js` παράγει `dist/` (προστατευμένη + αναγνώσιμη έκδοση)
- `android/` WebView εφαρμογή (κάμερα, QR, εκτύπωση PDF, αποθήκευση στις Λήψεις, ενημέρωση APK)
- `cloud/ClassInspection-Cloud.gs` Apps Script (συγχρονισμός, φωτογραφίες, αντίγραφα, ενημερώσεις)
- Νέα έκδοση: αλλάζεις `VERSION` + `CHANGELOG`, και push tag `vX.Y` → το GitHub Actions χτίζει, υπογράφει και βγάζει Release.
- Αυτόματο Release: όταν αλλάζει το `VERSION` στο main και δεν υπάρχει ακόμα tag `vX.Y`, το workflow βγάζει μόνο του Release με το υπογεγραμμένο APK.
