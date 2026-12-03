# AI Law Helper — Black Book / Final Year Project Report Documentation

This directory contains the complete, submission-quality Black Book / Final Year Project Report artifacts for the **AI Law Helper** project.

---

## 1. Directory Structure and Artifacts

```
docs/black-book/
├── AI_Law_Helper_Black_Book.docx       # Generated submission-ready project report
├── README.md                           # Documentation and regeneration guide (this file)
├── generate_black_book.py              # Python script constructing the DOCX report
├── render_diagrams_png.py              # Script rendering Figures 4.1 to 4.7 diagrams to PNG
├── create_placeholder_screenshots.py   # Script generating Figures 6.1 to 6.9 UI mockups
├── diagrams/                           # Mermaid source files (.mmd) and rendered PNGs
│   ├── fig4_1_system_architecture.mmd
│   ├── fig4_1_system_architecture.png
│   ├── fig4_2_data_flow.mmd
│   ├── fig4_2_data_flow.png
│   ├── fig4_3_sequence.mmd
│   ├── fig4_3_sequence.png
│   ├── fig4_4_use_case.mmd
│   ├── fig4_4_use_case.png
│   ├── fig4_5_retrieval_flowchart.mmd
│   ├── fig4_5_retrieval_flowchart.png
│   ├── fig4_6_deployment.mmd
│   ├── fig4_6_deployment.png
│   ├── fig4_7_data_model.mmd
│   └── fig4_7_data_model.png
└── screenshots/                        # Application UI screenshots and placeholders
    ├── fig6_1_home_screen.png
    ├── fig6_2_ask_ai_screen.png
    ├── fig6_3_legal_answer.png
    ├── fig6_4_expanded_source.png
    ├── fig6_5_library_screen.png
    ├── fig6_6_saved_answer_detail.png
    ├── fig6_7_settings_screen.png
    ├── fig6_8_responsive_layout.png
    └── fig6_9_safe_fallback_screen.png
```

---

## 2. How to Regenerate the Black Book DOCX

To regenerate all diagrams, screenshots, and the DOCX document from scratch:

```powershell
# 1. Install prerequisites (if not already installed)
pip install python-docx pillow

# 2. Render all Chapter 4 architecture diagrams
python docs\black-book\render_diagrams_png.py

# 3. Generate Chapter 6 screenshot placeholder images
python docs\black-book\create_placeholder_screenshots.py

# 4. Generate the complete DOCX Black Book
python docs\black-book\generate_black_book.py
```

The resulting file will be written to:
`C:\Projects\ai_law_helper\docs\black-book\AI_Law_Helper_Black_Book.docx` (~1.22 MB, ~90 pages).

---

## 3. How to Capture and Replace Real Screenshots

The generated report currently embeds high-resolution design placeholders for Figures 6.1 through 6.9. To substitute them with real running application screenshots:

### Step 1: Start the Backend and Ollama Services
```powershell
# Start Ollama
ollama serve

# In another terminal, start the Node.js Express backend
cd C:\Projects\ai_law_helper\backend
npm start
```

### Step 2: Launch the Flutter Application
```powershell
cd C:\Projects\ai_law_helper
flutter run -d windows
# Or launch on an Android/iOS emulator or Chrome
```

### Step 3: Capture Target Screens
1. **Figure 6.1 (`fig6_1_home_screen.png`)**:
   - Navigate to the Home tab.
   - Capture the full view showing the wordmark, editorial hero container, starter prompts, and legal disclaimer.
2. **Figure 6.2 (`fig6_2_ask_ai_screen.png`)**:
   - Navigate to the Ask AI tab (index 1) in initial state.
   - Capture the empty state with the guide instructions and multi-line composer.
3. **Figure 6.3 (`fig6_3_legal_answer.png`)**:
   - Enter query: `"What is theft under BNS Section 303?"` and tap Send.
   - Capture the conversation showing user bubble, Assistant Answer Panel, and citation badges.
4. **Figure 6.4 (`fig6_4_expanded_source.png`)**:
   - Tap on any citation badge or source card in the response.
   - Capture the expanded view showing the verbatim statutory excerpt, authority, and "Copy Citation" button.
5. **Figure 6.5 (`fig6_5_library_screen.png`)**:
   - Navigate to the Library tab (index 2).
   - Ensure at least one saved answer exists, and capture the SegmentedButton and search bar.
6. **Figure 6.6 (`fig6_6_saved_answer_detail.png`)**:
   - Tap on a saved answer in the Library list.
   - Capture the dedicated reading view with full answer text and embedded source cards.
7. **Figure 6.7 (`fig6_7_settings_screen.png`)**:
   - Navigate to the Settings tab (index 3).
   - Run the health check to display the "Connected" badge, and capture theme options and storage management.
8. **Figure 6.8 (`fig6_8_responsive_layout.png`)**:
   - Expand the desktop window beyond 850px width.
   - Capture the adaptive screen displaying the vertical `NavigationRail` and bounded reading container.
9. **Figure 6.9 (`fig6_9_safe_fallback_screen.png`)**:
   - Enter an out-of-scope query: `"What is Delaware corporate tax rate?"`
   - Capture the safe fallback response demonstrating zero citation hallucination.

### Step 4: Overwrite and Re-run
Save each PNG into `docs/black-book/screenshots/` with the exact corresponding filenames and re-run:
```powershell
python docs\black-book\generate_black_book.py
```

---

## 4. How to Convert DOCX to PDF

### Method A: Microsoft Word (Recommended)
1. Open `C:\Projects\ai_law_helper\docs\black-book\AI_Law_Helper_Black_Book.docx` in Microsoft Word.
2. Click **File** > **Save As** > Choose **PDF (*.pdf)** > **Save**.

### Method B: LibreOffice Headless (Command Line)
If LibreOffice is installed on your workstation:
```powershell
& "C:\Program Files\LibreOffice\program\soffice.exe" --headless --convert-to pdf --outdir "C:\Projects\ai_law_helper\docs\black-book" "C:\Projects\ai_law_helper\docs\black-book\AI_Law_Helper_Black_Book.docx"
```

### Method C: Python `docx2pdf` (Requires MS Word on Windows)
```powershell
pip install docx2pdf
python -c "from docx2pdf import convert; convert('docs/black-book/AI_Law_Helper_Black_Book.docx')"
```

---

## 5. Information Placeholders to Fill Before Submission

The generated DOCX includes standardized academic placeholders that must be customized with actual student and institutional details prior to final printing:

| Placeholder String | Location in Report | Description to Provide |
| :--- | :--- | :--- |
| `[NAME OF INSTITUTION / UNIVERSITY PLACEHOLDER]` | Cover Page | Affiliated University (e.g. University of Mumbai) |
| `[COLLEGE NAME PLACEHOLDER]` | Cover Page & Certificate | Full College / Institute Name |
| `[STUDENT NAME PLACEHOLDER]` | Cover, Certificate, Ack, Decl | Full Student Name |
| `[SEAT NUMBER PLACEHOLDER]` | Cover, Certificate, Ack, Decl | University Seat / Roll Number |
| `[PERMANENT REGISTRATION NUMBER]` | Cover Page | Student PRN Number |
| `[PROJECT GUIDE NAME PLACEHOLDER]` | Cover, Certificate, Ack, Decl | Guide Name and Academic Designation |
| `[HOD NAME PLACEHOLDER]` | Certificate Page | Head of Department Name |
| `[PRINCIPAL PLACEHOLDER]` | Certificate Page | Principal / Director Name |
| `[2025–2026 PLACEHOLDER]` | Cover Page & Certificate | Current Academic Year |
| `[DD/MM/YYYY PLACEHOLDER]` | Declaration Page | Date of Submission |
| `[CITY / CAMPUS PLACEHOLDER]` | Declaration Page | City / Campus Location |

---

## 6. Technical Fact Verification & Verified Citations

All technical claims in the Black Book have been verified directly against actual source files:
- **Flutter Version & Dependencies**: `pubspec.yaml` confirms Flutter SDK `^3.13.1`, `cupertino_icons: ^1.0.8`, `firebase_core: ^4.14.0`, and `path_provider: ^2.1.5`.
- **Backend Stack**: `backend/package.json` confirms Node.js CommonJS environment with `express ^5.2.1`, `@qdrant/js-client-rest ^1.19.0`, `wink-bm25-text-search ^3.1.2`, `cors ^2.8.6`, `dotenv ^17.4.2`, and `pdf-parse ^2.4.5`.
- **API Contract**: `backend/server.js` confirms routes `GET /api/health`, `POST /api/test-ai`, and `POST /api/legal/question` (input validated to 1,000 characters).
- **Dual-Gated Verification**: `backend/src/services/legalQuestionService.js` confirms Gate 1 (`verifiedSources.length === 0`) and Gate 2 (`isConfident` with threshold 0.60).
- **Post-Generation Citation Validation**: `backend/src/services/citationValidator.js` confirms regex extraction `/\b(?:section|sec\.?)\s+(\d+)(?:\s*\(\s*(\d+)\s*\))?/gi` and cross-referencing against retrieved sources.
- **Local Device Storage**: `lib/core/storage/local_storage_service.dart` confirms atomic file I/O storing `HistoryItem` and `SavedAnswer` to `ai_law_helper_storage.json`.
- **Automated Test Suite**: Executed `flutter test --reporter compact` confirming **89 passed tests with 0 failures**.

---

## 7. Diagram Source Files and Compilation

All diagrams are authored in Mermaid format under `docs/black-book/diagrams/`:
- `fig4_1_system_architecture.mmd`: System architecture topology.
- `fig4_2_data_flow.mmd`: Question processing Data Flow Diagram (DFD).
- `fig4_3_sequence.mmd`: Asynchronous sequence diagram.
- `fig4_4_use_case.mmd`: Flowchart-based use case model.
- `fig4_5_retrieval_flowchart.mmd`: Algorithmic retrieval and gating flowchart.
- `fig4_6_deployment.mmd`: Physical multi-tier deployment diagram.
- `fig4_7_data_model.mmd`: Entity class model and storage schema.

The corresponding high-resolution PNGs were generated via `render_diagrams_png.py` using Pillow, ensuring 100% offline reproducibility and perfect embedding in Microsoft Word.
