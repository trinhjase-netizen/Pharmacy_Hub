# Antimicrobial Renal Dosing Module (Pharmacy Hub)

## Integration Instructions
1. Extract the `renal-dosing` folder into your Pharmacy Hub tools directory (for example: `/pharmacy-hub/tools/renal-dosing/`).
2. Confirm the relative path in the top navigation bar of `renal-dosing.html`:
   `<a href="../../index.html" class="hub-back-link">`
   Adjust `../../index.html` if your main Pharmacy Hub home page sits at a different folder depth.
3. Add a link card on your main Pharmacy Hub page pointing to `tools/renal-dosing/renal-dosing.html`.

## Included Files
- `renal-dosing.html`: Main page structure, sticky Back to Pharmacy Hub navigation bar, clinical disclaimer, and input/output panels.
- `renal-dosing.css`: Responsive layout, light/dark mode support, and navigation styling.
- `renal-data.js`: Complete 42-antimicrobial dataset from Appendix 4 (Solomon Islands Antibiotic Guidelines).
- `renal-app.js`: Client-side search, CrCl range matching, and dialysis modality logic.

---
This is for informational purposes only. For medical advice or diagnosis, consult a professional. AI responses may include mistakes.
