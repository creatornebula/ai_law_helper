#!/usr/bin/env python3
"""
render_diagrams_png.py
Generates visual diagram PNGs for Figures 4.1 through 4.7 in docs/black-book/diagrams/.
These provide crisp, professional graphical diagrams for the final DOCX Black Book.
"""

import os
from PIL import Image, ImageDraw, ImageFont

DIAGRAMS_DIR = os.path.join(os.path.dirname(__file__), "diagrams")
os.makedirs(DIAGRAMS_DIR, exist_ok=True)

COLOR_BG = (255, 255, 255)
COLOR_SURFACE = (255, 255, 255)
COLOR_TEXT_PRIMARY = (50, 30, 30)
COLOR_TEXT_MUTED = (100, 100, 110)
COLOR_BOX_BG1 = (245, 247, 250)
COLOR_BOX_BG2 = (240, 244, 255)
COLOR_BOX_BORDER1 = (70, 90, 140)
COLOR_BOX_BORDER2 = (180, 100, 40)
COLOR_ARROW = (50, 60, 90)
COLOR_GATE_BG = (255, 248, 230)
COLOR_GATE_BORDER = (220, 140, 40)
COLOR_SUCCESS_BG = (235, 250, 235)
COLOR_FALLBACK_BG = (253, 237, 237)

def get_font(size, bold=False):
    font_names = ["timesbd.ttf" if bold else "times.ttf", "arialbd.ttf" if bold else "arial.ttf", "calibri.ttf"]
    for fn in font_names:
        try:
            return ImageFont.truetype(fn, size)
        except Exception:
            continue
    return ImageFont.load_default()

def draw_box(draw, x1, y1, x2, y2, title, subtitle=None, bg=COLOR_BOX_BG1, border=COLOR_BOX_BORDER1, radius=6):
    draw.rounded_rectangle([x1, y1, x2, y2], radius=radius, fill=bg, outline=border, width=2)
    font_title = get_font(16, bold=True)
    font_sub = get_font(13, bold=False)

    if subtitle:
        draw.text((x1 + 15, y1 + 10), title, fill=COLOR_TEXT_PRIMARY, font=font_title)
        y = y1 + 32
        for line in subtitle if isinstance(subtitle, list) else [subtitle]:
            draw.text((x1 + 15, y), line, fill=COLOR_TEXT_MUTED, font=font_sub)
            y += 18
    else:
        # Centered or single line
        draw.text((x1 + 15, y1 + 12), title, fill=COLOR_TEXT_PRIMARY, font=font_title)

def draw_arrow(draw, x1, y1, x2, y2, label=None):
    draw.line([x1, y1, x2, y2], fill=COLOR_ARROW, width=2)
    # Arrowhead
    if x2 > x1 and y1 == y2:
        draw.polygon([(x2, y2), (x2 - 10, y2 - 5), (x2 - 10, y2 + 5)], fill=COLOR_ARROW)
    elif y2 > y1 and x1 == x2:
        draw.polygon([(x2, y2), (x2 - 5, y2 - 10), (x2 + 5, y2 - 10)], fill=COLOR_ARROW)
    elif x2 < x1 and y1 == y2:
        draw.polygon([(x2, y2), (x2 + 10, y2 - 5), (x2 + 10, y2 + 5)], fill=COLOR_ARROW)
    elif y2 < y1 and x1 == x2:
        draw.polygon([(x2, y2), (x2 - 5, y2 + 10), (x2 + 5, y2 + 10)], fill=COLOR_ARROW)

    if label:
        font_lbl = get_font(12, bold=False)
        mid_x = (x1 + x2) // 2
        mid_y = (y1 + y2) // 2 - 14
        draw.text((mid_x - 30, mid_y), label, fill=COLOR_TEXT_PRIMARY, font=font_lbl)

def render_fig4_1():
    # fig4_1_system_architecture.png
    w, h = 1200, 800
    img = Image.new("RGB", (w, h), COLOR_BG)
    draw = ImageDraw.Draw(img)

    # Title
    font_h = get_font(22, bold=True)
    draw.text((40, 25), "Figure 4.1 — Overall System Architecture: AI Law Helper", fill=COLOR_TEXT_PRIMARY, font=font_h)

    # Subgraphs / Tiers
    # Tier 1: Client
    draw.rounded_rectangle([40, 70, 360, 750], radius=8, fill=(250, 252, 255), outline=(150, 170, 200), width=2)
    draw.text((60, 85), "TIER 1: FLUTTER CLIENT", fill=(40, 70, 120), font=get_font(16, bold=True))
    draw_box(draw, 60, 125, 340, 230, "Presentation Layer (UI)", ["• AppShell (Adaptive Navigation)", "• ChatScreen & Composer", "• LibraryScreen & SettingsScreen", "• Custom Brand Tokens (AppColors)"])
    draw_box(draw, 60, 250, 340, 350, "State Management", ["• ChatController (ChangeNotifier)", "• ListenableBuilder Re-renders", "• Local Session Orchestration", "• Optimistic Message Pipeline"])
    draw_box(draw, 60, 370, 340, 480, "Local Storage Service", ["• FileLocalStorageService (dart:io)", "• Local JSON Cache", "• Query History Management", "• Bookmarked Answers Storage"])
    draw_box(draw, 60, 500, 340, 610, "Network Layer (ApiClient)", ["• Native dart:io HttpClient", "• Explicit Timeout Gates (60s)", "• Typed Exception Mapping", "• Zero 3rd-party HTTP overhead"])

    # Connectors inside client
    draw_arrow(draw, 200, 230, 200, 250)
    draw_arrow(draw, 200, 350, 200, 370)
    draw_arrow(draw, 200, 480, 200, 500)

    # Tier 2: Backend API & Services
    draw.rounded_rectangle([410, 70, 780, 750], radius=8, fill=(255, 252, 248), outline=(210, 160, 110), width=2)
    draw.text((430, 85), "TIER 2: NODE.JS / EXPRESS BACKEND", fill=(160, 80, 20), font=get_font(16, bold=True))
    draw_box(draw, 430, 125, 760, 210, "Express HTTP Gateway (server.js)", ["• POST /api/legal/question", "• GET /api/health  |  POST /api/test-ai", "• Strict input validation & JSON limiter"])
    draw_box(draw, 430, 230, 760, 350, "legalQuestionService.js", ["• Dual-gated verification orchestrator", "• Gate 1: Verified canonical provisions", "• Gate 2: Confidence score >= 0.60 threshold", "• Intercepts unverified queries -> Fallback"])
    draw_box(draw, 430, 370, 760, 490, "generationService.js", ["• Prompt engineering & system persona", "• In-context statutory injection", "• Strict JSON Schema enforcement", "• Zero external legal knowledge constraint"])
    draw_box(draw, 430, 510, 760, 620, "citationValidator.js", ["• In-text Regex statutory section extractor", "• Exact subsection matching constraint", "• Hallucination detection & rejection"])

    draw_arrow(draw, 595, 210, 595, 230)
    draw_arrow(draw, 595, 350, 595, 370)
    draw_arrow(draw, 595, 490, 595, 510)

    # Tier 3: RAG & AI Inference
    draw.rounded_rectangle([820, 70, 1160, 750], radius=8, fill=(248, 255, 248), outline=(120, 180, 120), width=2)
    draw.text((840, 85), "TIER 3: HYBRID RAG & INFERENCE", fill=(30, 110, 40), font=get_font(16, bold=True))
    draw_box(draw, 840, 125, 1140, 220, "Hybrid Retrieval Service", ["• Query Classifier (queryClassifier.js)", "• Reciprocal Rank Fusion (RRF k=60)", "• Confidence Signal Aggregation"])
    draw_box(draw, 840, 240, 1140, 340, "Lexical Search Engine", ["• bm25Service.js (wink-bm25)", "• Legal tokenization & stopword removal", "• Exact section number boosts"])
    draw_box(draw, 840, 360, 1140, 460, "Dense Vector Engine (Qdrant)", ["• Qdrant Vector DB REST (Port 6333)", "• Dense statutory section embeddings", "• Cosine similarity distance metric"])
    draw_box(draw, 840, 480, 1140, 580, "Statutory Graph Traversal", ["• crossReferenceExpansionService.js", "• Traverses connected legal provisions", "• Subsections & explanations enrichment"])
    draw_box(draw, 840, 600, 1140, 710, "Ollama LLM Engine (Port 11434)", ["• Qwen-3:4B Instruct Generative Model", "• Deterministic temperature config", "• Strict JSON Schema adherence"])

    # Across-tier arrows
    draw_arrow(draw, 340, 555, 430, 165, "HTTP POST")
    draw_arrow(draw, 760, 290, 840, 170)
    draw_arrow(draw, 760, 430, 840, 650, "Prompt")

    img.save(os.path.join(DIAGRAMS_DIR, "fig4_1_system_architecture.png"), "PNG")
    print("Rendered fig4_1_system_architecture.png")

def render_fig4_2():
    # fig4_2_data_flow.png
    w, h = 1200, 600
    img = Image.new("RGB", (w, h), COLOR_BG)
    draw = ImageDraw.Draw(img)

    font_h = get_font(22, bold=True)
    draw.text((40, 25), "Figure 4.2 — Legal Question Data Flow Diagram (DFD)", fill=COLOR_TEXT_PRIMARY, font=font_h)

    # Flow steps horizontally
    draw_box(draw, 40, 100, 190, 210, "1. User Query", ["Input in ChatScreen", "e.g. 'What is theft?'", "Validated <= 1000ch"])
    draw_box(draw, 230, 100, 410, 210, "2. API Gateway", ["Express Server POST", "/api/legal/question", "JSON payload parsing"])
    draw_box(draw, 450, 100, 650, 210, "3. Query Classifier", ["Extract Section #", "Classify query role:", "lookup / concept / def"])

    draw_arrow(draw, 190, 155, 230, 155)
    draw_arrow(draw, 410, 155, 450, 155)

    # Fork to BM25 and Vector
    draw_box(draw, 700, 80, 910, 175, "4a. Wink BM25", ["Lexical keyword rank", "Exact section boost", "BM25 score compute"])
    draw_box(draw, 700, 195, 910, 290, "4b. Qdrant Vectors", ["Dense semantic vectors", "Cosine similarity", "Conceptual match"])

    draw_arrow(draw, 650, 140, 700, 125)
    draw_arrow(draw, 650, 170, 700, 240)

    # RRF Fusion
    draw_box(draw, 960, 135, 1160, 255, "5. RRF & Confidence", ["RRF (k=60) fusion", "Cross-ref expansion", "Multi-factor score"])
    draw_arrow(draw, 910, 125, 960, 170)
    draw_arrow(draw, 910, 240, 960, 210)

    # Gates and generation row
    draw.rounded_rectangle([960, 330, 1160, 420], radius=6, fill=COLOR_GATE_BG, outline=COLOR_GATE_BORDER, width=2)
    draw.text((980, 345), "Gate 1 & Gate 2 Check", fill=COLOR_TEXT_PRIMARY, font=get_font(15, bold=True))
    draw.text((980, 370), "Verified sources >= 1?", fill=COLOR_TEXT_MUTED, font=get_font(13))
    draw.text((980, 390), "Confidence >= 0.60?", fill=COLOR_TEXT_MUTED, font=get_font(13))
    draw_arrow(draw, 1060, 255, 1060, 330)

    draw_box(draw, 680, 330, 910, 420, "6. Ollama Generation", ["Qwen 3:4B Instruct", "Context: verified sources", "Strict JSON schema"])
    draw_arrow(draw, 960, 375, 910, 375, "Passed")

    draw_box(draw, 430, 330, 630, 420, "7. Citation Validator", ["Regex section extractor", "Cross-verify citations", "Reject hallucinations"])
    draw_arrow(draw, 680, 375, 430, 375)

    draw_box(draw, 180, 330, 380, 420, "8. UI Presentation", ["AssistantAnswerPanel", "Collapsible SourceCards", "Save to LocalStorage"], bg=COLOR_SUCCESS_BG)
    draw_arrow(draw, 430, 375, 380, 375, "Valid")

    # Fallback branch
    draw_box(draw, 500, 470, 850, 560, "Safe Fallback Response Path", ["Returns safe disclaimer & guidance", "Prevents false legal advice", "Zero hallucinations returned"], bg=COLOR_FALLBACK_BG, border=(200, 80, 80))
    draw_line_coords = [(1060, 420), (1060, 515), (850, 515)]
    draw.line(draw_line_coords, fill=(200, 80, 80), width=2)
    draw.polygon([(850, 515), (860, 510), (860, 520)], fill=(200, 80, 80))

    img.save(os.path.join(DIAGRAMS_DIR, "fig4_2_data_flow.png"), "PNG")
    print("Rendered fig4_2_data_flow.png")

def render_fig4_3():
    # fig4_3_sequence.png
    w, h = 1200, 750
    img = Image.new("RGB", (w, h), COLOR_BG)
    draw = ImageDraw.Draw(img)

    font_h = get_font(22, bold=True)
    draw.text((40, 25), "Figure 4.3 — System Sequence Diagram: Legal Question Resolution", fill=COLOR_TEXT_PRIMARY, font=font_h)

    # Lifeline actors
    actors = [
        ("Citizen User", 90),
        ("ChatScreen (UI)", 260),
        ("ChatController", 430),
        ("Express Backend", 600),
        ("Hybrid RAG", 770),
        ("Ollama LLM", 940),
        ("CitationValidator", 1100),
    ]

    for title, x in actors:
        draw_box(draw, x - 70, 70, x + 70, 115, title, bg=COLOR_BOX_BG2)
        draw.line([x, 115, x, 710], fill=(200, 205, 220), width=2)

    # Sequence steps
    steps = [
        (130, 0, 1, "Enters legal question in composer", True),
        (170, 1, 2, "submitQuestion(text)", True),
        (210, 2, 1, "Render user bubble & loading panel", False),
        (250, 2, 3, "HTTP POST /api/legal/question", True),
        (290, 3, 4, "hybridSearchWithConfidence(query, 5)", True),
        (330, 4, 4, "BM25 keyword search + Qdrant vectors", False),
        (370, 4, 4, "RRF Fusion (k=60) + Confidence scoring", False),
        (410, 4, 3, "Return verifiedSources & isConfident", False),
        (450, 3, 5, "generateLegalAnswer(query, verifiedSources)", True),
        (490, 5, 3, "Strict JSON: {answer, citations: [...]}", False),
        (530, 3, 6, "validateCitations(answer, verifiedSources)", True),
        (570, 6, 3, "Citations verified (No hallucination)", False),
        (610, 3, 2, "HTTP 200 {success: true, answer, sources}", False),
        (650, 2, 1, "Replace loading with AssistantAnswerPanel", False),
        (680, 1, 0, "Displays verified legal explanation with citations", False)
    ]

    for y, src_idx, dst_idx, msg, forward in steps:
        x1 = actors[src_idx][1]
        x2 = actors[dst_idx][1]
        if x1 == x2:
            # Self call
            draw.rectangle([x1, y - 5, x1 + 80, y + 25], fill=(245, 245, 255), outline=COLOR_BOX_BORDER1)
            draw.text((x1 + 90, y), msg, fill=COLOR_TEXT_PRIMARY, font=get_font(12, bold=True))
        else:
            draw.line([x1, y, x2, y], fill=COLOR_ARROW, width=2)
            if x2 > x1:
                draw.polygon([(x2, y), (x2 - 8, y - 4), (x2 - 8, y + 4)], fill=COLOR_ARROW)
            else:
                draw.polygon([(x2, y), (x2 + 8, y - 4), (x2 + 8, y + 4)], fill=COLOR_ARROW)
            mid = (x1 + x2) // 2
            draw.text((mid - 80, y - 16), msg, fill=COLOR_TEXT_PRIMARY, font=get_font(12))

    img.save(os.path.join(DIAGRAMS_DIR, "fig4_3_sequence.png"), "PNG")
    print("Rendered fig4_3_sequence.png")

def render_fig4_4():
    # fig4_4_use_case.png
    w, h = 1200, 700
    img = Image.new("RGB", (w, h), COLOR_BG)
    draw = ImageDraw.Draw(img)

    font_h = get_font(22, bold=True)
    draw.text((40, 25), "Figure 4.4 — Comprehensive Use Case Diagram: AI Law Helper", fill=COLOR_TEXT_PRIMARY, font=font_h)

    # Actor 1: Citizen / Seeker
    draw.ellipse([70, 150, 130, 210], fill=COLOR_BOX_BG2, outline=COLOR_BOX_BORDER1, width=2)
    draw.line([100, 210, 100, 300], fill=COLOR_TEXT_PRIMARY, width=3) # Body
    draw.line([60, 240, 140, 240], fill=COLOR_TEXT_PRIMARY, width=3)  # Arms
    draw.line([100, 300, 60, 380], fill=COLOR_TEXT_PRIMARY, width=3)  # Left leg
    draw.line([100, 300, 140, 380], fill=COLOR_TEXT_PRIMARY, width=3) # Right leg
    draw.text((40, 395), "Citizen / Legal Seeker", fill=COLOR_TEXT_PRIMARY, font=get_font(14, bold=True))

    # Boundary
    draw.rounded_rectangle([240, 80, 940, 660], radius=10, fill=(253, 253, 255), outline=COLOR_BOX_BORDER1, width=2)
    draw.text((260, 95), "AI Law Helper System Boundary", fill=(60, 80, 130), font=get_font(16, bold=True))

    # Use cases
    use_cases = [
        (300, 140, "UC-01: Ask Legal Question in Plain Language"),
        (300, 200, "UC-02: View Citations & Statutory Source Cards"),
        (300, 260, "UC-03: Expand Statutory Provisos & Explanations"),
        (300, 320, "UC-04: Copy Citation Text to Clipboard"),
        (300, 380, "UC-05: Save Legal Answer to Device Library"),
        (300, 440, "UC-06: Browse & Search Past Question History"),
        (300, 500, "UC-07: Search Saved Answers Locally"),
        (300, 560, "UC-08: Toggle Theme (System / Light / Dark)"),
        (300, 615, "UC-09: Verify Backend Server Connectivity"),
        (630, 160, "UC-10: Ingest & Preprocess Legal Statutes"),
        (630, 240, "UC-11: Build Hybrid Indices (BM25 + Vectors)"),
        (630, 320, "UC-12: Audit Retrieval Precision & Hallucinations"),
    ]

    for x, y, title in use_cases:
        w_box = 300
        draw.rounded_rectangle([x, y, x + w_box, y + 42], radius=21, fill=COLOR_SURFACE, outline=COLOR_BOX_BORDER2, width=2)
        draw.text((x + 15, y + 12), title, fill=COLOR_TEXT_PRIMARY, font=get_font(13, bold=True))

    # Actor 2: Curator / Admin
    draw.ellipse([1040, 150, 1100, 210], fill=COLOR_BOX_BG1, outline=COLOR_BOX_BORDER2, width=2)
    draw.line([1070, 210, 1070, 300], fill=COLOR_TEXT_PRIMARY, width=3)
    draw.line([1030, 240, 1110, 240], fill=COLOR_TEXT_PRIMARY, width=3)
    draw.line([1070, 300, 1030, 380], fill=COLOR_TEXT_PRIMARY, width=3)
    draw.line([1070, 300, 1110, 380], fill=COLOR_TEXT_PRIMARY, width=3)
    draw.text((1010, 395), "Legal Knowledge Curator", fill=COLOR_TEXT_PRIMARY, font=get_font(14, bold=True))

    # Connect Citizen to UC 1-9
    for i in range(9):
        x_uc, y_uc, _ = use_cases[i]
        draw.line([120, 260, x_uc, y_uc + 21], fill=(120, 130, 160), width=1)

    # Connect Curator to UC 10-12
    for i in range(9, 12):
        x_uc, y_uc, _ = use_cases[i]
        draw.line([1050, 260, x_uc + 300, y_uc + 21], fill=(180, 120, 80), width=1)

    img.save(os.path.join(DIAGRAMS_DIR, "fig4_4_use_case.png"), "PNG")
    print("Rendered fig4_4_use_case.png")

def render_fig4_5():
    # fig4_5_retrieval_flowchart.png
    w, h = 1200, 800
    img = Image.new("RGB", (w, h), COLOR_BG)
    draw = ImageDraw.Draw(img)

    font_h = get_font(22, bold=True)
    draw.text((40, 25), "Figure 4.5 — Multi-Stage Retrieval & Verification Flowchart", fill=COLOR_TEXT_PRIMARY, font=font_h)

    # Top pipeline
    draw_box(draw, 450, 70, 750, 130, "User Legal Query", "Normalize & sanitize input (<=1000ch)", bg=COLOR_BOX_BG2)
    draw_box(draw, 450, 160, 750, 220, "Query Classifier", "Extract section tokens & classify role")
    draw_arrow(draw, 600, 130, 600, 160)

    # Parallel retrieval
    draw_box(draw, 220, 260, 480, 330, "Wink BM25 Lexical", "Keyword term matching & section boost")
    draw_box(draw, 720, 260, 980, 330, "Qdrant Dense Vectors", "Semantic cosine similarity search")
    draw_arrow(draw, 530, 220, 350, 260)
    draw_arrow(draw, 670, 220, 850, 260)

    # Reciprocal Rank Fusion
    draw_box(draw, 450, 360, 750, 430, "Reciprocal Rank Fusion", "RRF merge (k=60) + Statutory Graph Expansion")
    draw_arrow(draw, 350, 330, 520, 360)
    draw_arrow(draw, 850, 330, 680, 360)

    # Gate 1
    draw.rounded_rectangle([470, 460, 730, 520], radius=6, fill=COLOR_GATE_BG, outline=COLOR_GATE_BORDER, width=2)
    draw.text((490, 475), "GATE 1: Verified Sources?", fill=COLOR_TEXT_PRIMARY, font=get_font(14, bold=True))
    draw.text((510, 495), "verifiedSources.length > 0", fill=COLOR_TEXT_MUTED, font=get_font(12))
    draw_arrow(draw, 600, 430, 600, 460)

    # Gate 2
    draw.rounded_rectangle([470, 550, 730, 610], radius=6, fill=COLOR_GATE_BG, outline=COLOR_GATE_BORDER, width=2)
    draw.text((500, 565), "GATE 2: Confidence >= 0.60?", fill=COLOR_TEXT_PRIMARY, font=get_font(14, bold=True))
    draw.text((510, 585), "Multi-factor agreement score", fill=COLOR_TEXT_MUTED, font=get_font(12))
    draw_arrow(draw, 600, 520, 600, 550, "Yes")

    # Generation & Gate 3
    draw_box(draw, 450, 640, 750, 710, "Grounded Generation", "Ollama Qwen-3:4B with verified context")
    draw_arrow(draw, 600, 610, 600, 640, "Pass")

    draw_box(draw, 450, 735, 750, 795, "Citation Validation Gate", "Regex section matcher & ID verifier", bg=COLOR_SUCCESS_BG)
    draw_arrow(draw, 600, 710, 600, 735)

    # Safe Fallback box on the right
    draw_box(draw, 880, 490, 1150, 590, "Safe Fallback Response", ["Interception triggered", "Return verified fallback disclaimer", "No fabricated citations"], bg=COLOR_FALLBACK_BG, border=(210, 90, 90))
    draw_arrow(draw, 730, 490, 880, 520, "No")
    draw_arrow(draw, 730, 580, 880, 550, "Low")

    img.save(os.path.join(DIAGRAMS_DIR, "fig4_5_retrieval_flowchart.png"), "PNG")
    print("Rendered fig4_5_retrieval_flowchart.png")

def render_fig4_6():
    # fig4_6_deployment.png
    w, h = 1200, 650
    img = Image.new("RGB", (w, h), COLOR_BG)
    draw = ImageDraw.Draw(img)

    font_h = get_font(22, bold=True)
    draw.text((40, 25), "Figure 4.6 — Multi-Tier Physical Deployment Architecture", fill=COLOR_TEXT_PRIMARY, font=font_h)

    # 4 Tier columns
    tiers = [
        ("CLIENT TIER", 50, 310, "User End Device (Android / iOS / Desktop)", [
            "• Compiled Flutter Executable",
            "• Material 3 UI Component Library",
            "• FileLocalStorageService (JSON cache)",
            "• HTTP Client with TLS support",
            "• Zero Python / Node runtime on device"
        ], (245, 248, 255), (80, 110, 170)),
        ("APPLICATION TIER", 340, 600, "Node.js Application Server", [
            "• Node.js v20+ / Express 5 Runtime",
            "• In-Memory BM25 Lexical Index",
            "• Statutory Canonical Repository",
            "• Dual-Gated Verification Logic",
            "• Port: 3000 (REST API / CORS)"
        ], (255, 250, 245), (190, 110, 50)),
        ("VECTOR DB TIER", 630, 890, "Qdrant Vector Database Server", [
            "• Qdrant Engine (Docker / Standalone)",
            "• Cosine Similarity Vector Index",
            "• Dense Embeddings Collection",
            "• Fast Statutory Neighbor Search",
            "• Port: 6333 (REST) / 6334 (gRPC)"
        ], (245, 255, 248), (60, 150, 80)),
        ("INFERENCE TIER", 920, 1160, "Ollama LLM Inference Runtime", [
            "• Ollama Daemon Server",
            "• Qwen 3:4B Instruct Generative Weights",
            "• Strict JSON Schema Enforcer",
            "• Deterministic Temperature Binding",
            "• Port: 11434 (/api/chat, /api/generate)"
        ], (255, 248, 252), (160, 70, 130))
    ]

    for label, x1, x2, subhead, bullets, bg, border in tiers:
        draw.rounded_rectangle([x1, 80, x2, 600], radius=8, fill=bg, outline=border, width=2)
        draw.text((x1 + 15, 95), label, fill=border, font=get_font(15, bold=True))
        draw.text((x1 + 15, 125), subhead, fill=COLOR_TEXT_PRIMARY, font=get_font(13, bold=True))
        y = 165
        for b in bullets:
            draw.text((x1 + 15, y), b, fill=COLOR_TEXT_MUTED, font=get_font(13))
            y += 32

    # Inter-tier communication pipes
    draw_arrow(draw, 310, 220, 340, 220, "HTTP/3000")
    draw_arrow(draw, 600, 220, 630, 220, "REST/6333")
    draw_arrow(draw, 600, 380, 920, 380, "REST/11434")

    img.save(os.path.join(DIAGRAMS_DIR, "fig4_6_deployment.png"), "PNG")
    print("Rendered fig4_6_deployment.png")

def render_fig4_7():
    # fig4_7_data_model.png
    w, h = 1200, 700
    img = Image.new("RGB", (w, h), COLOR_BG)
    draw = ImageDraw.Draw(img)

    font_h = get_font(22, bold=True)
    draw.text((40, 25), "Figure 4.7 — Entity Data Model & Storage Schema", fill=COLOR_TEXT_PRIMARY, font=font_h)

    # Class 1: LegalSource
    draw_box(draw, 50, 80, 420, 380, "LegalSource", [
        "+ String documentId",
        "+ String text",
        "+ String actName",
        "+ String sectionNumber",
        "+ String subsection",
        "+ String title",
        "+ String sourceAuthority",
        "+ String verificationStatus",
        "+ double semanticScore",
        "+ double keywordScore",
        "+ double hybridScore",
        "+ displayTitle() : String",
        "+ citationText() : String"
    ], bg=COLOR_BOX_BG2)

    # Class 2: LegalQuestionResponse
    draw_box(draw, 470, 80, 810, 300, "LegalQuestionResponse", [
        "+ bool success",
        "+ String answer",
        "+ List<LegalSource> sources",
        "+ RetrievalMetadata retrieval",
        "+ String model",
        "+ Map diagnostics",
        "+ isFallback : bool",
        "+ hasSources : bool"
    ])

    # Class 3: RetrievalMetadata
    draw_box(draw, 850, 80, 1160, 240, "RetrievalMetadata", [
        "+ int retrievedCount",
        "+ int verifiedCount",
        "+ double confidence",
        "+ String fallbackReason",
        "+ isFallback : bool"
    ], bg=COLOR_GATE_BG, border=COLOR_GATE_BORDER)

    # Class 4: SavedAnswer
    draw_box(draw, 50, 420, 420, 640, "SavedAnswer", [
        "+ String id",
        "+ String question",
        "+ String answer",
        "+ DateTime savedAt",
        "+ List<LegalSource> sources",
        "+ toJson() : Map",
        "+ fromJson(Map) : SavedAnswer"
    ], bg=COLOR_SUCCESS_BG)

    # Class 5: HistoryItem
    draw_box(draw, 470, 350, 810, 520, "HistoryItem", [
        "+ String id",
        "+ String question",
        "+ DateTime timestamp",
        "+ List<String> sourceTitles",
        "+ toJson() : Map",
        "+ fromJson(Map) : HistoryItem"
    ])

    # Class 6: LocalStorageFileSchema
    draw_box(draw, 850, 300, 1160, 560, "LocalStorageFileSchema (JSON)", [
        "+ int version",
        "+ String themeMode",
        "+ List<HistoryItem> history",
        "+ List<SavedAnswer> savedAnswers",
        "+ lastWriteError : Object",
        "+ init() : Future<void>",
        "+ persistToDisk() : void"
    ])

    # Relationships
    draw_arrow(draw, 470, 180, 420, 180, "1..* sources")
    draw_arrow(draw, 810, 160, 850, 160, "1..1 metadata")
    draw_arrow(draw, 235, 420, 235, 380, "1..* embed")
    draw_arrow(draw, 850, 400, 810, 400, "1..* history")
    draw_arrow(draw, 850, 460, 420, 460, "1..* answers")

    img.save(os.path.join(DIAGRAMS_DIR, "fig4_7_data_model.png"), "PNG")
    print("Rendered fig4_7_data_model.png")

def render_all():
    render_fig4_1()
    render_fig4_2()
    render_fig4_3()
    render_fig4_4()
    render_fig4_5()
    render_fig4_6()
    render_fig4_7()

if __name__ == "__main__":
    render_all()
