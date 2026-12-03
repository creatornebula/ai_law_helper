"""
Generates two Word documents for AI Law Helper:
  1. Project_How_It_Works.docx  — project workflow, architecture, structure
  2. Project_Technologies.docx  — all major technologies & techniques, importance-first
"""

from docx import Document
from docx.shared import Pt, Cm, RGBColor, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.style import WD_STYLE_TYPE
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
import os

OUT_DIR = os.path.dirname(os.path.abspath(__file__))

# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

def new_doc():
    doc = Document()
    # A4 page
    section = doc.sections[0]
    section.page_height = Cm(29.7)
    section.page_width  = Cm(21.0)
    section.top_margin    = Cm(2.54)
    section.bottom_margin = Cm(2.54)
    section.left_margin   = Cm(2.54)
    section.right_margin  = Cm(2.54)
    return doc

def set_font(run, name="Times New Roman", size=12, bold=False, color=None):
    run.font.name  = name
    run.font.size  = Pt(size)
    run.font.bold  = bold
    if color:
        run.font.color.rgb = RGBColor(*color)

def h1(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = p.add_run(text)
    set_font(run, size=18, bold=True, color=(82, 43, 41))  # Espresso
    p.paragraph_format.space_before = Pt(18)
    p.paragraph_format.space_after  = Pt(6)
    return p

def h2(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = p.add_run(text)
    set_font(run, size=14, bold=True, color=(50, 50, 50))
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after  = Pt(3)
    return p

def h3(doc, text):
    p = doc.add_paragraph()
    run = p.add_run(text)
    set_font(run, size=12, bold=True)
    p.paragraph_format.space_before = Pt(8)
    p.paragraph_format.space_after  = Pt(2)
    return p

def body(doc, text, indent=False):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    run = p.add_run(text)
    set_font(run, size=11)
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.line_spacing = Pt(16)
    if indent:
        p.paragraph_format.left_indent = Cm(0.8)
    return p

def bullet(doc, text, level=0):
    p = doc.add_paragraph(style="List Bullet")
    run = p.add_run(text)
    set_font(run, size=11)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.left_indent = Cm(0.5 + level * 0.5)
    return p

def numbered(doc, text, level=0):
    p = doc.add_paragraph(style="List Number")
    run = p.add_run(text)
    set_font(run, size=11)
    p.paragraph_format.space_after = Pt(3)
    return p

def code_block(doc, text):
    """Monospaced shaded paragraph."""
    p = doc.add_paragraph()
    run = p.add_run(text)
    set_font(run, name="Courier New", size=9)
    p.paragraph_format.left_indent  = Cm(0.8)
    p.paragraph_format.right_indent = Cm(0.8)
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after  = Pt(6)
    # Grey shading
    pPr = p._p.get_or_add_pPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"),   "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"),  "F0F0F0")
    pPr.append(shd)
    return p

def divider(doc):
    doc.add_paragraph("─" * 80)

def table_row(table, cells, bold_first=False):
    row = table.add_row()
    for i, text in enumerate(cells):
        cell = row.cells[i]
        p = cell.paragraphs[0]
        run = p.add_run(str(text))
        set_font(run, size=10, bold=(bold_first and i == 0))
    return row

def add_header_row(table, headers):
    row = table.rows[0]
    for i, h in enumerate(headers):
        cell = row.cells[i]
        p = cell.paragraphs[0]
        run = p.add_run(h)
        set_font(run, size=10, bold=True, color=(255, 255, 255))
        # Dark header fill
        tc   = cell._tc
        tcPr = tc.get_or_add_tcPr()
        shd  = OxmlElement("w:shd")
        shd.set(qn("w:val"),   "clear")
        shd.set(qn("w:color"), "auto")
        shd.set(qn("w:fill"),  "522B29")
        tcPr.append(shd)

def rating_bar(score, max_score=10):
    filled = "█" * score
    empty  = "░" * (max_score - score)
    return f"{filled}{empty}  {score}/{max_score}"

# ═════════════════════════════════════════════════════════════════════════════
# DOCUMENT 1: How It Works + Project Structure + Ratings
# ═════════════════════════════════════════════════════════════════════════════

def build_doc1():
    doc = new_doc()

    # ── Cover ─────────────────────────────────────────────────────────────
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("AI LAW HELPER")
    set_font(r, size=28, bold=True, color=(82, 43, 41))
    doc.add_paragraph()

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("How It Works · Project Architecture · Code Structure · Quality Ratings")
    set_font(r, size=13, color=(80, 80, 80))
    doc.add_paragraph()

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("An AI-powered Indian Legal Information Assistant")
    set_font(r, size=12)
    doc.add_paragraph()
    divider(doc)

    # ── Section 1: What the Project Is ───────────────────────────────────
    h1(doc, "1. What Is AI Law Helper?")
    body(doc, (
        "AI Law Helper is an offline-first, hallucination-resistant legal information assistant "
        "designed specifically for Indian criminal law under the Bharatiya Nyaya Sanhita (BNS) 2023. "
        "It lets any user — citizen, law student, or paralegal — ask plain-language questions about "
        "Indian statutory provisions and receive grounded, citation-backed answers without sending "
        "personal queries to external cloud services."
    ))
    body(doc, (
        "The system is built across two independently deployable tiers: a Flutter mobile/desktop "
        "application (frontend) and a Node.js/Express API server (backend). The backend runs entirely "
        "on a local machine using the Ollama runtime for both text generation and embedding, and a "
        "Qdrant vector database for semantic search — no third-party API keys are required."
    ))

    # ── Section 2: End-to-End Request Flow ───────────────────────────────
    h1(doc, "2. End-to-End Request Flow")
    body(doc, (
        "The journey of a single question from the user's device to a verified legal answer "
        "passes through seven distinct stages:"
    ))

    steps = [
        ("Stage 1 — User Input (Flutter)",
         "The user types a question (max 1,000 characters) into the ChatScreen composer. "
         "The SendButton is disabled while any request is in flight, preventing double submission. "
         "The ChatController.submitQuestion() method validates the input, adds a user bubble "
         "to the message list, inserts a LoadingPanel, and fires an HTTP POST to the backend."),

        ("Stage 2 — HTTP Transport (ApiClient → Express)",
         "The Flutter ApiClient uses dart:io's HttpClient to POST JSON {\"question\": \"...\"} "
         "to POST /api/legal/question. It enforces a 15-second connection timeout and a "
         "75-second response timeout (to allow for local LLM inference). The backend validates "
         "the request body: the question must be a non-empty string of ≤ 1,000 characters."),

        ("Stage 3 — Query Classification (queryClassifier.js)",
         "The backend classifies the incoming question into one of five types: section_lookup, "
         "definition, penalty, exception, or general. Each type sets the semantic/keyword "
         "retrieval weight ratio. For example, 'What is Section 303?' is classified as "
         "section_lookup (35% semantic / 65% keyword); 'What is the meaning of theft?' is "
         "definition (65% semantic / 35% keyword). This ensures that exact section references "
         "get precise matches while conceptual questions prioritise semantic similarity."),

        ("Stage 4 — Hybrid Retrieval with RRF (hybridRetrievalService.js)",
         "Two retrieval engines run in parallel: "
         "(a) BM25 keyword search via wink-bm25-text-search, with field weights of 3× for "
         "sectionNumber, 2× for title and actName, and 1× for text. "
         "(b) Dense vector search via Qdrant using qwen3-embedding:0.6b (1024-dimensional). "
         "Results from both engines are merged using Reciprocal Rank Fusion (RRF, k=60): "
         "score(d) = Σ 1/(k + rank_i(d)). "
         "A multi-factor confidence score is then computed from six signals — semantic similarity, "
         "rank agreement between engines, score separation, explicit section reference boost, "
         "result coherence, and concept coverage — using calibrated weights summing to 1."),

        ("Stage 5 — Three-Gate Safety Check (legalQuestionService.js)",
         "Gate 1 (Source Gate): If no retrieved document has verificationStatus = 'verified', "
         "the system immediately returns a safe fallback response — no LLM is called. "
         "Gate 2 (Confidence Gate): If the composite confidence score is below 0.60, a fallback "
         "is returned. The threshold can be bypassed at calibration time. "
         "Gate 3 (Post-Generation Citation Gate): After the LLM generates a response, both the "
         "metadata citations (documentId/sectionNumber in the JSON) and the inline text citations "
         "(regex match on 'Section N') are validated against the retrieved source list. Any "
         "hallucinated citation causes rejection and fallback."),

        ("Stage 6 — Grounded LLM Generation (generationService.js)",
         "Only after all gates pass does the backend call Ollama's /api/chat endpoint with the "
         "qwen3:4b-instruct model. The prompt includes all verified source text verbatim and "
         "strict rules: do not invent provisions, do not invent documentIds, cite only from the "
         "given sources. Ollama is instructed to return structured JSON matching the schema "
         "{answer: string, citations: [{documentId, sectionNumber}]} using Ollama's native "
         "JSON format constraint (format: <schema>). The response is parsed, validated, and "
         "returned as the answer."),

        ("Stage 7 — Response Rendering (Flutter)",
         "The Flutter ChatController receives the JSON response and adds an assistant message "
         "to the conversation. The AssistantAnswerPanel renders the answer text with save/copy "
         "actions. Each verified source is displayed as a collapsible SourceCard showing the "
         "act name, section number, source authority, verbatim statutory text, and a copy-citation "
         "button. The question is automatically saved to the local history file (ai_law_helper_storage.json) "
         "via FileLocalStorageService."),
    ]

    for title, detail in steps:
        h3(doc, title)
        body(doc, detail, indent=True)

    # ── Section 3: Fallback Behaviour ─────────────────────────────────────
    h1(doc, "3. Fallback Behaviour")
    body(doc, (
        "When any of the three safety gates fail, the system returns a standardised fallback "
        "response instead of a potentially hallucinated answer. The fallback includes:"
    ))
    bullet(doc, 'answer: "I could not find sufficiently verified legal sources to answer this question."')
    bullet(doc, "sources: [] — empty source list")
    bullet(doc, "retrieval metadata: retrievedCount, verifiedCount, confidence, and fallbackReason")
    body(doc, (
        "The Flutter frontend detects the fallback by checking sources.isEmpty and isFallback, "
        "and renders an appropriate message to the user without implying that the answer is legally "
        "verified. The fallbackReason field (no_verified_sources, low_confidence, "
        "no_citation_found, unsupported_citation) is included in development mode diagnostics."
    ))

    # ── Section 4: Local Data & Persistence ──────────────────────────────
    h1(doc, "4. Local Data and Offline Persistence")
    body(doc, (
        "All user data is stored locally on the device. No cloud account, login, or remote "
        "synchronisation is required. The FileLocalStorageService writes a single JSON file — "
        "ai_law_helper_storage.json — to the app's documents directory (resolved by path_provider's "
        "getApplicationDocumentsDirectory()). This file stores:"
    ))
    bullet(doc, "themeMode — 'system', 'light', or 'dark'")
    bullet(doc, "history — list of HistoryItem objects (question, timestamp, sourceTitles)")
    bullet(doc, "savedAnswers — list of SavedAnswer objects (question, answer, sources, savedAt)")
    body(doc, (
        "Write failures are surfaced via rethrow rather than silently dropped, so the UI can "
        "notify the user. Concurrent writes are serialised — only one Future<void> write executes "
        "at a time — preventing lost updates."
    ))

    # ── Section 5: Project Structure ──────────────────────────────────────
    h1(doc, "5. Project Directory Structure")

    h2(doc, "5.1 Repository Root")
    code_block(doc,
        "ai_law_helper/\n"
        "├── lib/                   Flutter application source\n"
        "├── test/                  Flutter unit and widget tests (89 tests)\n"
        "├── backend/               Node.js/Express API server\n"
        "├── legal-data/            Preprocessed BNS 2023 canonical JSON\n"
        "├── docs/                  Generated documentation (Black Book, this file)\n"
        "├── android/               Android build configuration\n"
        "├── pubspec.yaml           Flutter dependencies\n"
        "└── README.md              Project overview\n"
    )

    h2(doc, "5.2 Flutter Frontend — lib/")
    code_block(doc,
        "lib/\n"
        "├── main.dart                      App entry point, Firebase init (optional)\n"
        "├── app.dart                       MaterialApp, theme wiring, AppShell route\n"
        "│\n"
        "├── core/\n"
        "│   ├── config/\n"
        "│   │   └── api_config.dart        API base URL, timeouts, platform detection\n"
        "│   ├── network/\n"
        "│   │   ├── api_client.dart        dart:io HttpClient wrapper, POST/GET methods\n"
        "│   │   └── api_exception.dart     Typed error class (timeout, unreachable, server)\n"
        "│   ├── storage/\n"
        "│   │   └── local_storage_service.dart  FileLocalStorageService, JSON persistence\n"
        "│   ├── theme/\n"
        "│   │   ├── app_colors.dart        Brand palette (Espresso, VanillaCustard, ...)\n"
        "│   │   ├── app_theme.dart         Light + Dark ThemeData\n"
        "│   │   ├── app_typography.dart    TextStyle definitions\n"
        "│   │   ├── app_radius.dart        BorderRadius tokens\n"
        "│   │   └── app_spacing.dart       Spacing constants\n"
        "│   └── widgets/\n"
        "│       ├── app_shell.dart          Adaptive navigation (BottomBar / Rail)\n"
        "│       ├── assistant_answer_panel.dart  Answer display + copy actions\n"
        "│       ├── source_card.dart        Collapsible legal source viewer\n"
        "│       ├── composer.dart           Multi-line text input with send button\n"
        "│       ├── send_button.dart        Semantic-labelled submit button\n"
        "│       ├── user_message_bubble.dart  Chat message bubble\n"
        "│       ├── loading_panel.dart      In-flight indicator\n"
        "│       ├── error_panel.dart        Error + retry UI\n"
        "│       ├── empty_state.dart        Empty list/history placeholder\n"
        "│       ├── primary_button.dart     Brand-styled CTA button\n"
        "│       ├── secondary_button.dart   Outline button\n"
        "│       ├── prompt_tile.dart        Tappable sample-question chip\n"
        "│       ├── info_banner.dart        Informational notice strip\n"
        "│       ├── warning_banner.dart     Warning notice strip\n"
        "│       ├── legal_list_row.dart     Single-row list item\n"
        "│       ├── section_header.dart     Section title row\n"
        "│       └── text_action.dart        Labelled icon action button\n"
        "│\n"
        "├── data/\n"
        "│   ├── models/\n"
        "│   │   ├── legal_question_request.dart   POST body model\n"
        "│   │   ├── legal_question_response.dart  Full API response model\n"
        "│   │   ├── legal_source.dart             Source document model + helpers\n"
        "│   │   ├── retrieval_metadata.dart        Confidence + counts model\n"
        "│   │   ├── history_item.dart             Single history record\n"
        "│   │   └── saved_answer.dart             Saved answer record\n"
        "│   └── repositories/\n"
        "│       └── legal_question_repository.dart  Interface + HTTP implementation\n"
        "│\n"
        "└── features/\n"
        "    ├── home/\n"
        "    │   └── home_screen.dart         Landing screen, previews, prompt chips\n"
        "    ├── chat/\n"
        "    │   ├── chat_screen.dart          Conversation UI, scroll, message list\n"
        "    │   ├── chat_controller.dart      ChangeNotifier state machine\n"
        "    │   └── chat_state.dart           ChatMessage, ChatMessageType models\n"
        "    ├── library/\n"
        "    │   ├── library_screen.dart       Saved answers + history tabs, search\n"
        "    │   └── saved_answer_detail_view.dart  Full saved answer reader\n"
        "    └── settings/\n"
        "        └── settings_screen.dart      Theme, health check, privacy, about\n"
    )

    h2(doc, "5.3 Node.js Backend — backend/")
    code_block(doc,
        "backend/\n"
        "├── server.js                        Express entry point, routes, error handler\n"
        "│\n"
        "├── src/\n"
        "│   ├── services/\n"
        "│   │   ├── legalQuestionService.js  Orchestrator: retrieval → gates → generation\n"
        "│   │   ├── generationService.js     Ollama /api/chat call, JSON schema enforcement\n"
        "│   │   ├── embeddingService.js      Ollama /api/embed call, 1024-d vectors\n"
        "│   │   └── citationValidator.js     Regex + metadata citation validation\n"
        "│   │\n"
        "│   ├── rag/\n"
        "│   │   ├── hybridRetrievalService.js  BM25 + Qdrant RRF fusion, confidence scoring\n"
        "│   │   ├── bm25Service.js             wink-bm25-text-search wrapper, field weights\n"
        "│   │   ├── retrievalService.js         Qdrant vector search wrapper\n"
        "│   │   ├── queryClassifier.js          5-type query classifier, weight selection\n"
        "│   │   ├── legalDataRuntime.js         Startup: load JSON, init BM25 + graph\n"
        "│   │   ├── legalDocumentRepository.js  In-memory document store\n"
        "│   │   ├── canonicalToRetrievalDocument.js  Schema converter\n"
        "│   │   ├── crossReferenceExpansionService.js  Graph-based reference expansion\n"
        "│   │   ├── crossReferenceGraphStore.js  Singleton graph store\n"
        "│   │   ├── legalChunker.js             Document chunking utilities\n"
        "│   │   ├── legalDocumentSchema.js       Schema definitions\n"
        "│   │   └── ingestLegalData.js           Qdrant ingestion script (run once)\n"
        "│   │\n"
        "│   └── preprocessing/\n"
        "│       ├── bnsStructureParser.js         PDF → hierarchical section tree\n"
        "│       ├── bnsCanonicalConverter.js      Converts raw parse to canonical schema\n"
        "│       ├── pdfTextCleaner.js             Whitespace/artifact removal\n"
        "│       ├── processCanonicalDocument.js   Full preprocessing pipeline driver\n"
        "│       ├── legalSchema.js                Canonical document schema\n"
        "│       ├── crossReferenceNormalizer.js   Builds cross-reference graph\n"
        "│       ├── versionManager.js             Change detection + versioning\n"
        "│       ├── versionService.js             Version history API\n"
        "│       ├── contentHash.js                SHA-based content fingerprinting\n"
        "│       ├── changeDetector.js             Document diff comparison\n"
        "│       └── ingestionDecision.js          Decides skip/update/insert for Qdrant\n"
        "│\n"
        "└── package.json                     Dependencies: express, cors, dotenv,\n"
        "                                     wink-bm25-text-search, @qdrant/js-client-rest,\n"
        "                                     pdf-parse, nodemon\n"
    )

    h2(doc, "5.4 Legal Data — legal-data/")
    code_block(doc,
        "legal-data/\n"
        "└── processed/\n"
        "    └── bns/\n"
        "        └── bns-2023-canonical.json   Preprocessed BNS 2023 document corpus\n"
        "                                       Contains: section hierarchy, subsections,\n"
        "                                       provisos, explanations, illustrations.\n"
        "                                       Source: Official Gazette of India PDFs.\n"
    )

    h2(doc, "5.5 Test Suite — test/")
    code_block(doc,
        "test/\n"
        "├── api_client_and_repository_test.dart  ApiClient, timeout, error mapping\n"
        "├── app_shell_test.dart                  Navigation rail/bar responsive tests\n"
        "├── chat_screen_test.dart                ChatScreen widget, send, copy, order\n"
        "├── home_screen_test.dart                Home screen rendering, prompt tiles\n"
        "├── library_screen_test.dart             Library tabs, search, delete\n"
        "├── local_storage_test.dart              FileLocalStorageService persistence\n"
        "├── models_test.dart                     JSON parsing, nullable fields\n"
        "├── settings_screen_test.dart            Theme toggle, health check, privacy\n"
        "├── theme_contrast_test.dart             WCAG AA/AAA contrast ratio checks\n"
        "├── widget_test.dart                     App smoke test\n"
        "└── widgets_test.dart                    Core widget unit tests\n"
        "\n"
        "Total: 89 tests, 89 passing (flutter test)\n"
    )

    # ── Section 6: Ratings ─────────────────────────────────────────────────
    h1(doc, "6. Quality Ratings")
    body(doc, (
        "The following ratings are based on a thorough inspection of the actual source code. "
        "Each dimension is scored out of 10. Ratings reflect the current state of the codebase "
        "including known gaps identified during audit."
    ))

    h2(doc, "6.1 Backend Ratings")

    tbl = doc.add_table(rows=1, cols=4)
    tbl.style = "Table Grid"
    add_header_row(tbl, ["Dimension", "Score", "Bar", "Notes"])
    ratings_backend = [
        ("Architecture",         9, "Clean 3-tier separation: Express → service → RAG/generation. Startup gate ensures data is ready before serving."),
        ("RAG Pipeline",         9, "Hybrid BM25 + Qdrant + RRF is sophisticated. Query classifier adapts weights per query type. Cross-reference graph expansion is a standout feature."),
        ("Hallucination Safety", 9, "Three independent gates (source, confidence, citation) with safe fallback. Structured JSON schema enforced at LLM output level."),
        ("Code Quality",         8, "Strict mode everywhere, good function decomposition, no global state leaks. Minor: model name mismatch between server.js and generationService.js defaults."),
        ("Error Handling",       7, "Express 4xx/5xx handler present. Fallback logic robust. Missing: timeouts on Ollama generation and embedding calls; no graceful BM25-only degradation when Qdrant is offline."),
        ("Preprocessing",        9, "PDF→canonical→retrieval pipeline with version management, content hashing, and change detection. Production-grade ingestion tooling."),
        ("Security",             5, "No rate limiting, no Helmet security headers, no authentication. Body size limit (1 MB) is the only protection. Acceptable for a local/dev server, concerning for public deployment."),
        ("Testability",          6, "No unified test runner in package.json. Individual test scripts exist but no npm test integration. No backend unit test CI."),
        ("Documentation",        7, "Code is well-commented. No README-level API contract docs. Environment variable defaults conflict (model name)."),
        ("Overall Backend",      8, "A genuinely sophisticated RAG system built with careful thought around hallucination prevention. Reliability and security gaps are known and addressable."),
    ]
    for dim, score, note in ratings_backend:
        r = tbl.add_row()
        cells = [dim, f"{score}/10", rating_bar(score), note]
        for i, text in enumerate(cells):
            p = r.cells[i].paragraphs[0]
            run = p.add_run(text)
            set_font(run, name="Courier New" if i == 2 else "Times New Roman", size=9 if i == 2 else 10, bold=(i == 0))

    doc.add_paragraph()
    h2(doc, "6.2 Frontend Ratings")

    tbl2 = doc.add_table(rows=1, cols=4)
    tbl2.style = "Table Grid"
    add_header_row(tbl2, ["Dimension", "Score", "Bar", "Notes"])
    ratings_frontend = [
        ("Architecture",         9, "Clean feature-first layout with shared core/. ChangeNotifier state management is appropriate for this scope. Repository pattern with interface + implementation."),
        ("UI Quality",           9, "Custom design system (Espresso/VanillaCustard palette), WCAG AAA contrast, editorial typography, responsive NavigationBar/Rail. SourceCard expand/collapse is polished."),
        ("Accessibility",        8, "Semantic labels on all icon-only controls, tooltips, reduced-motion support via MediaQuery.disableAnimations. Minor gap: SourceCard AnimatedRotation ignores disableAnimations."),
        ("Responsive Design",    9, "Breakpoint at 840 dp for BottomNavigationBar→NavigationRail switch. Content width capped for readability on wide screens. 320×640 and 900×800 layout tested."),
        ("State Management",     8, "ChatController.submitQuestion() is a clean async state pipeline. In-flight guard prevents double-submit. Error restoration on failure is thoughtful."),
        ("Networking",           9, "Native dart:io HttpClient with explicit connect (15 s) and response (75 s) timeouts. Typed ApiException with user-facing messages. Platform-aware base URL (10.0.2.2 for emulator)."),
        ("Local Storage",        8, "JSON file persistence with path_provider. Atomic writes, failure surfaced via rethrow. Single-singleton pattern with test injection support."),
        ("Test Coverage",        8, "89 tests across 11 files. Widget, model, storage, API, navigation, and contrast tests. Missing: no end-to-end live backend test."),
        ("Code Quality",         9, "dart format clean, flutter analyze 0 issues. Consistent naming, no unused imports, well-structured builds. Minimal third-party dependencies."),
        ("Overall Frontend",     9, "A polished, professional Flutter app. Small accessibility gap and missing live E2E test are the only notable shortcomings."),
    ]
    for dim, score, note in ratings_frontend:
        r = tbl2.add_row()
        for i, text in enumerate([dim, f"{score}/10", rating_bar(score), note]):
            p = r.cells[i].paragraphs[0]
            run = p.add_run(str(text))
            set_font(run, name="Courier New" if i == 2 else "Times New Roman", size=9 if i == 2 else 10, bold=(i == 0))

    doc.add_paragraph()
    h2(doc, "6.3 Overall Project Rating")

    tbl3 = doc.add_table(rows=1, cols=3)
    tbl3.style = "Table Grid"
    add_header_row(tbl3, ["Layer", "Score", "Summary"])
    for row_data in [
        ("Backend",  "8.0 / 10", "Sophisticated RAG pipeline; reliability & security gaps addressable"),
        ("Frontend", "8.8 / 10", "Professional Flutter app; minor accessibility & E2E test gap"),
        ("Overall",  "8.4 / 10", "Production-quality architecture for a student/research project"),
    ]:
        r = tbl3.add_row()
        for i, text in enumerate(row_data):
            p = r.cells[i].paragraphs[0]
            run = p.add_run(text)
            set_font(run, size=11, bold=(i == 0))

    # ── Section 7: Known Issues Summary ──────────────────────────────────
    h1(doc, "7. Known Issues and Gaps")
    issues = [
        ("High",   "No timeout on Ollama generation/embedding calls — can hang indefinitely"),
        ("High",   "Model name mismatch: server.js defaults to 'qwen3:4b', generationService.js to 'qwen3:4b-instruct-2507-q4_K_M'"),
        ("High",   "No BM25-only fallback when Qdrant/embedding is offline — entire request fails"),
        ("Medium", "Embedding dimension hardcoded to 1024 — breaks if a different model is configured"),
        ("Medium", "Citation regex misses lettered subsections like 303(1)(a) or 69A"),
        ("Medium", "Qdrant must be manually seeded — not auto-indexed on startup"),
        ("Low",    "No rate limiting or Helmet security headers (acceptable for local dev)"),
        ("Low",    "SourceCard AnimatedRotation does not check MediaQuery.disableAnimations"),
        ("Low",    "No automated npm test runner — backend tests are standalone scripts only"),
        ("Low",    "No live Flutter-to-backend end-to-end test in CI"),
    ]
    for severity, desc in issues:
        colour = {"High": "(🔴 High)", "Medium": "(🟡 Medium)", "Low": "(🔵 Low)"}[severity]
        bullet(doc, f"{colour} {desc}")

    path = os.path.join(OUT_DIR, "Project_How_It_Works.docx")
    doc.save(path)
    print(f"Saved: {path}")
    return path


# ═════════════════════════════════════════════════════════════════════════════
# DOCUMENT 2: Technologies & Techniques — Importance First
# ═════════════════════════════════════════════════════════════════════════════

def build_doc2():
    doc = new_doc()

    # ── Cover ─────────────────────────────────────────────────────────────
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("AI LAW HELPER")
    set_font(r, size=28, bold=True, color=(82, 43, 41))
    doc.add_paragraph()

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("Technologies & Techniques — Prioritised by Importance")
    set_font(r, size=13, color=(80, 80, 80))
    doc.add_paragraph()
    divider(doc)

    body(doc, (
        "This document lists every major technology and technique used in the AI Law Helper project. "
        "Entries are ordered strictly from most to least critical: removing a higher-ranked item "
        "would prevent the core function of the system, while removing a lower-ranked item would "
        "only reduce polish or convenience."
    ))

    tech_entries = [
        # ── TIER 1: Core Architecture ────────────────────────────────────
        {
            "rank": 1,
            "tier": "TIER 1 — Core Architecture",
            "name": "Retrieval-Augmented Generation (RAG)",
            "kind": "Technique / Architecture Pattern",
            "importance": "CRITICAL — the system's entire value proposition",
            "description": (
                "RAG is the central architectural technique. Instead of relying on the LLM's "
                "parametric knowledge (which may contain outdated or incorrect legal information), "
                "the system first retrieves relevant statutory provisions from a verified corpus, "
                "then constructs a prompt that includes those provisions as context. The LLM is "
                "instructed to answer ONLY using the provided text. This grounds every answer in "
                "citable, verifiable sources and is the primary defence against hallucination."
            ),
            "where": "hybridRetrievalService.js → generationService.js → legalQuestionService.js",
        },
        {
            "rank": 2,
            "tier": None,
            "name": "Dual-Gated Verification (Three Safety Gates)",
            "kind": "Technique — Hallucination Prevention",
            "importance": "CRITICAL — unique safety architecture",
            "description": (
                "Three independent gates prevent hallucinated or low-confidence answers from "
                "reaching the user:\n"
                "  Gate 1 (Source Gate): At least one retrieved document must have verificationStatus='verified'. "
                "If not, the LLM is never called.\n"
                "  Gate 2 (Confidence Gate): A multi-factor composite score must exceed 0.60. "
                "Computed from six signals with calibrated weights.\n"
                "  Gate 3 (Post-Generation Citation Gate): After generation, both inline text "
                "citations (regex) and JSON metadata citations (documentId/sectionNumber) are "
                "validated against the retrieved source list. Any fabricated citation triggers a "
                "safe fallback response."
            ),
            "where": "legalQuestionService.js, citationValidator.js",
        },
        {
            "rank": 3,
            "tier": None,
            "name": "Hybrid Retrieval — BM25 + Dense Vector Search + RRF",
            "kind": "Technique — Information Retrieval",
            "importance": "CRITICAL — determines retrieval quality",
            "description": (
                "Two retrieval engines run in parallel and their rankings are merged:\n"
                "  BM25 (Best Match 25): Probabilistic keyword search. Excels at exact section "
                "number lookups and specific legal terminology. Field weights: sectionNumber=3×, "
                "title=actName=2×, text=1×.\n"
                "  Dense Vector Search (Qdrant): Semantic similarity using 1024-dimensional "
                "embeddings from qwen3-embedding:0.6b. Excels at conceptual questions.\n"
                "  Reciprocal Rank Fusion (RRF, k=60): score(d) = Σ 1/(k + rank_i(d)). "
                "Combines rankings without needing to normalise raw scores across engines."
            ),
            "where": "hybridRetrievalService.js, bm25Service.js, retrievalService.js",
        },
        # ── TIER 2: LLM & Inference ───────────────────────────────────────
        {
            "rank": 4,
            "tier": "TIER 2 — LLM & Inference",
            "name": "Ollama (Local LLM Runtime)",
            "kind": "Runtime / Infrastructure",
            "importance": "CRITICAL — removes cloud dependency",
            "description": (
                "Ollama runs quantized large language models locally. It exposes two HTTP APIs "
                "used by this project: /api/chat (text generation with JSON schema enforcement) "
                "and /api/embed (text embedding generation). Running models locally means no API "
                "keys, no per-token cost, no user data leaving the machine, and no network "
                "dependency for inference."
            ),
            "where": "generationService.js (port 11434), embeddingService.js",
        },
        {
            "rank": 5,
            "tier": None,
            "name": "Qwen3:4B Instruct (Language Model)",
            "kind": "AI Model",
            "importance": "CRITICAL — the generative component",
            "description": (
                "Qwen3:4B is a 4-billion parameter instruction-tuned language model from Alibaba. "
                "It is used for answer generation. The instruct variant follows system prompts and "
                "rules precisely. A quantized version (q4_K_M) is used for efficient local inference "
                "on consumer hardware. The model is constrained via Ollama's format parameter to "
                "output structured JSON matching a defined schema, ensuring parseable, structured "
                "responses every time."
            ),
            "where": "generationService.js (CHAT_MODEL env var)",
        },
        {
            "rank": 6,
            "tier": None,
            "name": "Qwen3-Embedding:0.6B (Embedding Model)",
            "kind": "AI Model",
            "importance": "HIGH — powers semantic search",
            "description": (
                "A 0.6-billion parameter embedding model producing 1024-dimensional dense vectors. "
                "Used to convert both stored legal provisions and incoming user questions into a "
                "shared semantic vector space, enabling conceptual similarity matching beyond "
                "keyword overlap. The embedding model runs locally via Ollama."
            ),
            "where": "embeddingService.js (EMBEDDING_MODEL env var)",
        },
        {
            "rank": 7,
            "tier": None,
            "name": "Qdrant Vector Database",
            "kind": "Database / Infrastructure",
            "importance": "HIGH — persistent semantic index",
            "description": (
                "Qdrant is an open-source vector database that stores and queries 1024-dimensional "
                "embedding vectors. Legal provisions are ingested once and stored in Qdrant; at "
                "query time, the user's question is embedded and an approximate nearest-neighbour "
                "search returns the most semantically similar provisions. Qdrant runs locally via "
                "Docker or a standalone binary."
            ),
            "where": "retrievalService.js, qdrantService.js, @qdrant/js-client-rest",
        },
        # ── TIER 3: Frontend ──────────────────────────────────────────────
        {
            "rank": 8,
            "tier": "TIER 3 — Frontend Framework",
            "name": "Flutter (UI Framework)",
            "kind": "Framework / Language — Dart",
            "importance": "HIGH — entire user interface",
            "description": (
                "Flutter is Google's cross-platform UI toolkit written in Dart. It compiles to "
                "native Android, iOS, Windows, macOS, and Linux. The entire user interface — "
                "ChatScreen, HomeScreen, LibraryScreen, SettingsScreen, AppShell, and all widgets "
                "— is built in Flutter. Key Flutter features used: ChangeNotifier for state "
                "management, MediaQuery for responsive layout and reduced-motion detection, "
                "Navigator for screen routing, and ScaffoldMessenger for snackbars."
            ),
            "where": "lib/ (entire Flutter application)",
        },
        {
            "rank": 9,
            "tier": None,
            "name": "ChangeNotifier (State Management)",
            "kind": "Pattern / Flutter",
            "importance": "HIGH — drives all UI reactivity",
            "description": (
                "ChatController extends ChangeNotifier. It is the single source of truth for "
                "conversation state: message list, isLoading flag, and last failed question. "
                "Widgets wrap ChatController in a ListenableBuilder/ChangeNotifierProvider "
                "equivalent, rebuilding only when notifyListeners() is called. This lightweight "
                "pattern is appropriate for a single-screen stateful feature and avoids "
                "heavyweight state management overhead."
            ),
            "where": "lib/features/chat/chat_controller.dart",
        },
        {
            "rank": 10,
            "tier": None,
            "name": "Adaptive Responsive Layout",
            "kind": "Technique — UI/UX",
            "importance": "HIGH — multi-screen support",
            "description": (
                "AppShell uses a breakpoint of 840 logical pixels. Below this width it renders "
                "NavigationBar (bottom bar); at or above it renders NavigationRail (left sidebar). "
                "Individual screens use LayoutBuilder + ConstrainedBox(maxWidth) to centre content "
                "on wide displays. This provides a coherent experience from a 320 dp phone to a "
                "1200 dp desktop window."
            ),
            "where": "lib/features/shell/app_shell.dart",
        },
        {
            "rank": 11,
            "tier": None,
            "name": "Custom Editorial Design System",
            "kind": "Technique — Design",
            "importance": "MEDIUM-HIGH — visual identity and accessibility",
            "description": (
                "A complete design token system: AppColors (Espresso #522B29, VanillaCustard "
                "#F2F3AE, Toasted Almond #E08E45, Pale Slate #B9C0DA, Light Green #C7E6C8), "
                "AppTypography (headline, body, label styles), AppRadius (4/8/12/16/24 dp tokens), "
                "and AppSpacing. Light and dark ThemeData derived from these tokens. All 14 "
                "foreground/background pairings pass WCAG AA contrast (> 4.5:1); most pass WCAG AAA."
            ),
            "where": "lib/core/theme/",
        },
        # ── TIER 4: Backend Infrastructure ───────────────────────────────
        {
            "rank": 12,
            "tier": "TIER 4 — Backend Infrastructure",
            "name": "Node.js + Express 5 (API Server)",
            "kind": "Runtime + Framework",
            "importance": "HIGH — API gateway and orchestrator",
            "description": (
                "Node.js (v20+) hosts the Express 5 web server that exposes three endpoints: "
                "GET /api/health, POST /api/test-ai, and POST /api/legal/question. Express "
                "middleware handles CORS, JSON body parsing (1 MB limit), and a global error "
                "handler that serialises all errors to a consistent JSON shape. The server "
                "waits for initializeLegalData() to complete before accepting requests, ensuring "
                "the BM25 index and cross-reference graph are ready."
            ),
            "where": "backend/server.js",
        },
        {
            "rank": 13,
            "tier": None,
            "name": "wink-bm25-text-search (BM25 Engine)",
            "kind": "Library — Information Retrieval",
            "importance": "HIGH — keyword retrieval engine",
            "description": (
                "An in-memory BM25 implementation from the wink-nlp ecosystem. Documents are "
                "indexed at startup from the canonical JSON. Field weights favour sectionNumber "
                "(3×) to prioritise exact section matches. Tokenisation uses Unicode-aware "
                "normalisation. The index is queried in sub-milliseconds, making BM25 the "
                "fastest retrieval path for exact queries."
            ),
            "where": "backend/src/rag/bm25Service.js",
        },
        {
            "rank": 14,
            "tier": None,
            "name": "Query Classification (5-Type Classifier)",
            "kind": "Technique — NLP",
            "importance": "MEDIUM-HIGH — adapts retrieval strategy per question type",
            "description": (
                "A rule-based classifier maps each incoming question to one of five types: "
                "section_lookup (e.g. 'What is Section 303?'), definition (e.g. 'What is theft?'), "
                "penalty (e.g. 'What is the punishment for robbery?'), exception "
                "(e.g. 'Are there exceptions to Section 100?'), or general. Each type selects a "
                "different semantic/keyword weight split and a different provision-role boost table "
                "(e.g. penalty queries boost subsection results; definition queries penalise illustrations)."
            ),
            "where": "backend/src/rag/queryClassifier.js",
        },
        {
            "rank": 15,
            "tier": None,
            "name": "Cross-Reference Graph Expansion",
            "kind": "Technique — Knowledge Graph",
            "importance": "MEDIUM — improves completeness of retrieval",
            "description": (
                "A directed graph of inter-section references is built at startup from the "
                "canonical JSON. When a section is retrieved, the graph expander follows outgoing "
                "edges to include linked sections (e.g. a definition section referenced in the "
                "answer section). This catches relevant provisions that scored below the retrieval "
                "cutoff but are semantically essential."
            ),
            "where": "backend/src/rag/crossReferenceExpansionService.js, crossReferenceGraphStore.js",
        },
        {
            "rank": 16,
            "tier": None,
            "name": "Parent–Child Provision Expansion",
            "kind": "Technique — Retrieval",
            "importance": "MEDIUM — ensures subsection context",
            "description": (
                "When a subsection is retrieved, its parent section is automatically included. "
                "When a section is retrieved for query types that need subsection detail (penalty, "
                "section_lookup, section_concept), its subsections, provisos, and exceptions are "
                "pulled in. Illustrations are excluded. This is capped at MAX_PARENT_CHILD=5 "
                "additional documents to avoid context bloat."
            ),
            "where": "backend/src/rag/hybridRetrievalService.js (expandParentChild)",
        },
        # ── TIER 5: Data Processing ───────────────────────────────────────
        {
            "rank": 17,
            "tier": "TIER 5 — Legal Data Processing",
            "name": "PDF → Canonical JSON Preprocessing Pipeline",
            "kind": "Technique — Data Engineering",
            "importance": "HIGH — without this, no retrieval is possible",
            "description": (
                "A multi-stage preprocessing pipeline converts official BNS Gazette PDFs into "
                "structured canonical JSON: (1) pdfTextCleaner removes headers, footers, and "
                "OCR artifacts; (2) bnsStructureParser parses the hierarchical provision tree "
                "(chapters → sections → subsections → provisos/explanations/illustrations); "
                "(3) bnsCanonicalConverter maps parsed nodes to the canonical schema with stable "
                "documentId keys; (4) crossReferenceNormalizer extracts and validates "
                "inter-section references; (5) versionManager detects content changes and "
                "decides which documents need re-ingestion into Qdrant."
            ),
            "where": "backend/src/preprocessing/",
        },
        {
            "rank": 18,
            "tier": None,
            "name": "Content Hashing + Change Detection",
            "kind": "Technique — Data Engineering",
            "importance": "MEDIUM — enables incremental updates",
            "description": (
                "Each canonical document is fingerprinted using a SHA-based content hash. On "
                "subsequent runs, the ingestionDecision module compares hashes to decide whether "
                "to skip (unchanged), update (modified), or insert (new) documents in Qdrant. "
                "This avoids full re-ingestion when only a subset of provisions change."
            ),
            "where": "backend/src/preprocessing/contentHash.js, changeDetector.js, ingestionDecision.js",
        },
        # ── TIER 6: Networking & Storage ─────────────────────────────────
        {
            "rank": 19,
            "tier": "TIER 6 — Networking & Storage",
            "name": "dart:io HttpClient (Native HTTP)",
            "kind": "Library — Flutter Networking",
            "importance": "MEDIUM-HIGH — zero external HTTP dependency",
            "description": (
                "The Flutter API client uses Dart's built-in dart:io HttpClient rather than a "
                "third-party package like http or dio. This avoids an external dependency while "
                "providing full control over connection timeouts (15 s), response timeouts (75 s), "
                "and content-type headers. The ApiConfig class resolves the base URL per platform: "
                "localhost:3000 on desktop, 10.0.2.2:3000 on Android emulator, and a custom "
                "URL via --dart-define=API_BASE_URL for physical devices."
            ),
            "where": "lib/core/network/api_client.dart, lib/core/config/api_config.dart",
        },
        {
            "rank": 20,
            "tier": None,
            "name": "path_provider + dart:io JSON File Storage",
            "kind": "Library + Technique — Local Persistence",
            "importance": "MEDIUM — offline-first data persistence",
            "description": (
                "The FileLocalStorageService resolves the storage file path using path_provider's "
                "getApplicationDocumentsDirectory() — a platform-appropriate, user-owned directory. "
                "All data is serialised to/from JSON using dart:convert. Writes are serialised "
                "(one Future at a time) to prevent race conditions. Failures are rethrown so the "
                "UI can surface a storage error to the user."
            ),
            "where": "lib/core/storage/local_storage_service.dart",
        },
        {
            "rank": 21,
            "tier": None,
            "name": "pdf-parse (PDF Text Extraction)",
            "kind": "Library — Node.js",
            "importance": "MEDIUM — required for data ingestion only",
            "description": (
                "The pdf-parse Node.js library extracts raw text from official Gazette PDF files. "
                "This is a preprocessing-time dependency only — it is not required during normal "
                "API serving. Once the canonical JSON is generated, pdf-parse is no longer needed "
                "at runtime."
            ),
            "where": "backend/src/preprocessing/inspectBnsPdf.js",
        },
        # ── TIER 7: Testing & Quality ─────────────────────────────────────
        {
            "rank": 22,
            "tier": "TIER 7 — Testing & Quality Assurance",
            "name": "Flutter Test Framework (flutter_test)",
            "kind": "Testing Framework",
            "importance": "MEDIUM — 89 tests, 100% pass rate",
            "description": (
                "Flutter's built-in test framework provides unit testing (pure Dart logic), "
                "widget testing (widget rendering and interaction with a fake Flutter engine), "
                "and golden/screenshot tests. This project uses unit tests for models and storage, "
                "widget tests for all screens (ChatScreen, HomeScreen, LibraryScreen, "
                "SettingsScreen, AppShell), layout overflow tests at specific viewport sizes, "
                "WCAG contrast ratio tests, and snackbar/clipboard interaction tests."
            ),
            "where": "test/ (89 tests across 11 files)",
        },
        {
            "rank": 23,
            "tier": None,
            "name": "WCAG AA/AAA Contrast Compliance Testing",
            "kind": "Technique — Accessibility",
            "importance": "MEDIUM — verified by automated tests",
            "description": (
                "The theme_contrast_test.dart file programmatically computes relative luminance "
                "for each foreground/background colour pair in the design system using the WCAG "
                "formula and asserts that all pairings meet at least WCAG AA (4.5:1 for normal "
                "text, 3:1 for large text). Most pairings exceed WCAG AAA (7:1). This "
                "guarantees legibility for users with low vision and validates the design tokens."
            ),
            "where": "test/theme_contrast_test.dart, lib/core/theme/app_colors.dart",
        },
        {
            "rank": 24,
            "tier": None,
            "name": "Reduced-Motion Accessibility Support",
            "kind": "Technique — Accessibility",
            "importance": "MEDIUM — respects OS accessibility settings",
            "description": (
                "ChatScreen checks MediaQuery.disableAnimations before deciding whether to use "
                "animateTo() (smooth scroll) or jumpTo() (instant scroll) when new messages arrive. "
                "Message list items skip their TweenAnimationBuilder entrance animation when "
                "disableAnimations is true. This respects the 'Reduce Motion' setting on Android "
                "and iOS, preventing discomfort for users with vestibular disorders."
            ),
            "where": "lib/features/chat/chat_screen.dart",
        },
        # ── TIER 8: Configuration & DevOps ───────────────────────────────
        {
            "rank": 25,
            "tier": "TIER 8 — Configuration & Tooling",
            "name": "dotenv (Environment Configuration)",
            "kind": "Library — Node.js",
            "importance": "LOW-MEDIUM — separates config from code",
            "description": (
                "The dotenv library loads environment variables from a .env file at startup. "
                "This allows operators to configure PORT, OLLAMA_URL, CHAT_MODEL, "
                "EMBEDDING_MODEL, and QDRANT_URL without modifying source code. The .env file "
                "is excluded from version control to prevent secret exposure."
            ),
            "where": "backend/server.js, backend/.env (not in repo)",
        },
        {
            "rank": 26,
            "tier": None,
            "name": "Dart --dart-define (Flutter Build-Time Config)",
            "kind": "Technique — Build Configuration",
            "importance": "LOW-MEDIUM — controls API endpoint per environment",
            "description": (
                "API_BASE_URL is passed to the Flutter build at compile time via "
                "--dart-define=API_BASE_URL=... rather than being hardcoded. This allows the same "
                "app binary to point to a development server (localhost), a staging server, or a "
                "production HTTPS endpoint by changing the build command without touching source. "
                "In release mode, the app refuses non-HTTPS URLs as a security guard."
            ),
            "where": "lib/core/config/api_config.dart",
        },
        {
            "rank": 27,
            "tier": None,
            "name": "nodemon (Development Hot-Reload)",
            "kind": "Developer Tool — Node.js",
            "importance": "LOW — developer convenience only",
            "description": (
                "nodemon watches backend source files and automatically restarts the Node.js "
                "server on file changes during development. It is a devDependency only and is "
                "not used in production."
            ),
            "where": "backend/package.json (devDependencies)",
        },
        {
            "rank": 28,
            "tier": None,
            "name": "CORS Middleware",
            "kind": "Library — Node.js",
            "importance": "LOW — enables browser/emulator access",
            "description": (
                "The cors npm package adds the Access-Control-Allow-Origin header to Express "
                "responses. This is necessary for the Flutter web build and for browser-based "
                "tools to call the API during development. For production, CORS origins should "
                "be restricted to the known client origins."
            ),
            "where": "backend/server.js (app.use(cors()))",
        },
        {
            "rank": 29,
            "tier": None,
            "name": "dart format + flutter analyze (Static Quality Tools)",
            "kind": "Developer Tool — Flutter/Dart",
            "importance": "LOW — code hygiene, no runtime impact",
            "description": (
                "dart format enforces consistent Dart code formatting (2-space indent, line "
                "length 80). flutter analyze runs the Dart analyzer, reporting type errors, "
                "unused imports, deprecated API usage, and lint violations. Both tools are run "
                "before every test run. At the time of writing: 0 format changes needed, "
                "0 analyzer issues."
            ),
            "where": "Project-wide tooling",
        },
    ]

    current_tier = None
    for entry in tech_entries:
        if entry["tier"] and entry["tier"] != current_tier:
            current_tier = entry["tier"]
            h1(doc, current_tier)

        h2(doc, f"#{entry['rank']} — {entry['name']}")

        # Metadata row
        p = doc.add_paragraph()
        meta = f"Type: {entry['kind']}   |   Importance: {entry['importance']}"
        run = p.add_run(meta)
        set_font(run, size=10, bold=True, color=(82, 43, 41))
        p.paragraph_format.space_after = Pt(4)

        body(doc, entry["description"])

        # Where used
        p = doc.add_paragraph()
        run = p.add_run("Used in: ")
        set_font(run, size=10, bold=True)
        run2 = p.add_run(entry["where"])
        set_font(run2, name="Courier New", size=9)
        p.paragraph_format.space_after = Pt(8)

    # ── Summary Table ─────────────────────────────────────────────────────
    h1(doc, "Summary Table — All Technologies")
    tbl = doc.add_table(rows=1, cols=4)
    tbl.style = "Table Grid"
    add_header_row(tbl, ["#", "Technology / Technique", "Type", "Importance"])
    for e in tech_entries:
        r = tbl.add_row()
        for i, text in enumerate([str(e["rank"]), e["name"], e["kind"], e["importance"].split(" — ")[0]]):
            p = r.cells[i].paragraphs[0]
            run = p.add_run(text)
            set_font(run, size=9, bold=(i == 0))

    path = os.path.join(OUT_DIR, "Project_Technologies.docx")
    doc.save(path)
    print(f"Saved: {path}")
    return path


# ═════════════════════════════════════════════════════════════════════════════
if __name__ == "__main__":
    os.makedirs(OUT_DIR, exist_ok=True)
    p1 = build_doc1()
    p2 = build_doc2()
    print("\nDone.")
    print(f"  Doc 1: {p1}")
    print(f"  Doc 2: {p2}")
