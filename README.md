# Pharmacy Hub — Complete Offline Site Package

## Folder Structure
```text
pharmacy-hub/
├── index.html                  # Main Pharmacy Hub landing page
├── hub.css                     # Landing page styles (light/dark mode)
├── README.md                   # Setup and deployment guide
└── tools/
    └── renal-dosing/
        ├── renal-dosing.html   # Antimicrobial Renal Dosing page (with Back to Hub nav)
        ├── renal-dosing.css    # Tool styles (light/dark mode)
        ├── renal-data.js       # 42-antimicrobial Appendix 4 dataset
        └── renal-app.js        # Search, CrCl band matching & dialysis logic
```

## How to Use
1. Extract the `pharmacy-hub` folder anywhere on your computer, shared clinic drive, or static web server.
2. Open `pharmacy-hub/index.html` in any web browser—no internet connection or server backend is required.
3. Click **Antimicrobial Renal Dosing** to open the Appendix 4 reference tool, and use the sticky **← Back to Pharmacy Hub** link at the top left to return to `index.html`.

---
This is for informational purposes only. For medical advice or diagnosis, consult a professional. AI responses may include mistakes.
