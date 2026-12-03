"use strict";

/**
 * Regression tests for the vocabulary-aware coverage fix.
 *
 * Change tested: `contentTerms(question)` → `contentTerms(bm25Query)` at
 * hybridRetrievalService.js L682 (was L677 before the fix).
 *
 * Run with:
 *   node backend/test-coverage-fix.js
 *
 * These tests are self-contained unit tests that call __internal helpers
 * directly and use a minimal in-process BM25 corpus.  No Qdrant, no Ollama,
 * no network, no legalDataRuntime are required.
 *
 * Exit 0 = all tests passed.
 * Exit 1 = one or more tests failed.
 */

const {
  __internal: { contentTerms, conceptCoverage, scoreConfidence, CONFIG },
} = require("./src/rag/hybridRetrievalService");

const { expandQuery } = require("./src/preprocessing/queryExpander");
const { initializeBM25, searchBM25 } = require("./src/rag/bm25Service");

/* ─────────────────────────────────────────────────────────────────────────
   Micro test harness (same pattern as test-synonym-expansion.js)
   ───────────────────────────────────────────────────────────────────────── */

let passed = 0;
let failed = 0;
const failures = [];

function assert(condition, label) {
  if (condition) {
    console.log(`  ✓  ${label}`);
    passed++;
  } else {
    console.error(`  ✗  ${label}`);
    failed++;
    failures.push(label);
  }
}

function section(title) {
  console.log(`\n── ${title} ${"─".repeat(Math.max(0, 60 - title.length))}`);
}

/* ─────────────────────────────────────────────────────────────────────────
   Minimal BNS-like test corpus (no network access needed).
   ───────────────────────────────────────────────────────────────────────── */

const THEFT_DOC = {
  documentId: "bns-2023-section-303",
  actName: "The Bharatiya Nyaya Sanhita, 2023",
  sectionNumber: "303",
  title: "Theft",
  text:
    "Whoever, intending to take dishonestly any moveable property out of the " +
    "possession of any person without that person's consent, moves that " +
    "property in order to such taking, is said to commit theft.",
};

const HURT_DOC = {
  documentId: "bns-2023-section-115",
  actName: "The Bharatiya Nyaya Sanhita, 2023",
  sectionNumber: "115",
  title: "Voluntarily causing hurt",
  text:
    "Whoever does any act with the intention of thereby causing hurt to any " +
    "person, or with the knowledge that he is likely thereby to cause hurt to " +
    "any person, and does thereby cause hurt to any person, is said voluntarily " +
    "to cause hurt.",
};

const EXTORTION_DOC = {
  documentId: "bns-2023-section-308",
  actName: "The Bharatiya Nyaya Sanhita, 2023",
  sectionNumber: "308",
  title: "Extortion",
  text:
    "Whoever intentionally puts any person in fear of any injury to that person " +
    "or to any other, and thereby dishonestly induces the person so put in fear " +
    "to deliver to any person any property or valuable security, commits extortion.",
};

const CRIMINAL_BREACH_DOC = {
  documentId: "bns-2023-section-316",
  actName: "The Bharatiya Nyaya Sanhita, 2023",
  sectionNumber: "316",
  title: "Criminal breach of trust",
  text:
    "Whoever, being in any manner entrusted with property, or with any dominion " +
    "over property, dishonestly misappropriates or converts to his own use that " +
    "property, commits criminal breach of trust.",
};

const CORPUS = [THEFT_DOC, HURT_DOC, EXTORTION_DOC, CRIMINAL_BREACH_DOC];

initializeBM25(CORPUS);

/* ─────────────────────────────────────────────────────────────────────────
   Section 1: contentTerms — expanded query contains statutory vocabulary
   ───────────────────────────────────────────────────────────────────────── */
section("1. contentTerms() — expanded query includes statutory vocabulary");

{
  const rawQuestion = "What happens when someone is caught stealing?";
  const expanded = expandQuery(rawQuestion);

  const termsFromOriginal = contentTerms(rawQuestion);
  const termsFromExpanded = contentTerms(expanded);

  console.log(`     Original question  : "${rawQuestion}"`);
  console.log(`     Expanded bm25Query : "${expanded}"`);
  console.log(`     Terms (original)   : [${termsFromOriginal.join(", ")}]`);
  console.log(`     Terms (expanded)   : [${termsFromExpanded.join(", ")}]`);

  assert(
    termsFromOriginal.length >= 1,
    "Original question has at least one content term (sanity check)",
  );

  assert(
    termsFromExpanded.length > termsFromOriginal.length,
    "Expanded query produces more content terms than the original question",
  );

  // "theft" stems to "theft" (≤5 chars) — must appear after expansion
  assert(
    termsFromExpanded.includes("theft"),
    'Expanded query terms include "theft" (stem of statutory word)',
  );

  // "steal" (stem of "stealing") should be in both
  assert(
    termsFromExpanded.includes("steal"),
    'Expanded terms still include "steal" (original word preserved)',
  );

  assert(
    !termsFromOriginal.includes("theft"),
    'Original question terms do NOT include "theft" (verifies the gap this fix closes)',
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   Section 2: conceptCoverage — colloquial query improves with expanded terms
   ───────────────────────────────────────────────────────────────────────── */
section("2. conceptCoverage() — colloquial query improves after expansion");

{
  const rawQuestion = "What happens when someone is caught stealing?";
  const expanded = expandQuery(rawQuestion);

  const termsOriginal = contentTerms(rawQuestion);
  const termsExpanded = contentTerms(expanded);

  const coverageOriginal = conceptCoverage(termsOriginal, THEFT_DOC);
  const coverageExpanded = conceptCoverage(termsExpanded, THEFT_DOC);

  console.log(`     Coverage (original terms, Theft doc) : ${coverageOriginal}`);
  console.log(`     Coverage (expanded terms, Theft doc) : ${coverageExpanded}`);

  assert(
    coverageOriginal !== null,
    "Coverage with original terms is measurable (not null)",
  );

  assert(
    coverageExpanded !== null,
    "Coverage with expanded terms is measurable (not null)",
  );

  assert(
    coverageExpanded > coverageOriginal,
    `Coverage improves after expansion (${coverageOriginal} → ${coverageExpanded})`,
  );

  assert(
    coverageExpanded > 0,
    "Coverage with expanded terms is strictly greater than zero",
  );

  // Cross-check: HURT_DOC is unrelated — coverage should not be inflated
  const coverageHurt = conceptCoverage(termsExpanded, HURT_DOC);
  console.log(`     Coverage (expanded terms, Hurt doc)  : ${coverageHurt}`);

  // "theft" and "steal"/"dishon" stems don't appear in the Hurt section text
  // so coverage should stay low (≤ coverage for Theft doc).
  assert(
    coverageHurt === null || coverageHurt <= coverageExpanded,
    "Unrelated Hurt section has coverage ≤ Theft section (no unjustified inflation)",
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   Section 3: scoreConfidence — coverage signal improves for colloquial query
   ───────────────────────────────────────────────────────────────────────── */
section("3. scoreConfidence() — coverage signal compares before vs after");

{
  const rawQuestion = "What happens when someone is caught stealing?";
  const expanded = expandQuery(rawQuestion);

  // Build a synthetic ranked candidate that resembles the real retrieval output
  // for section-303-subsection-1.  Scores chosen to reproduce the failing case.
  const syntheticCandidate = {
    documentId: "bns-2023-section-303-subsection-1",
    rawSemanticScore: 0.52,   // ~rank 20 of 20 (low semantic match)
    semanticScore: 0.52,
    semanticRank: 20,
    rawKeywordScore: 4.5,
    keywordScore: 1.0,
    keywordRank: 1,           // BM25 rank 1 after expansion
    explicitSectionMatch: false,
    queryType: "general",
    result: THEFT_DOC,
    hybridScore: 0.38,        // representative post-RRF score
    // coverage will be injected per scenario below
  };

  const queryProfile = { type: "general", semanticWeight: 0.7, keywordWeight: 0.3 };
  const ctx = {
    queryProfile,
    candidateLimit: 20,
    mode: "none",
    target: { found: false, documentId: null, sectionNumber: null },
  };

  // Scenario A: coverage computed from original question (old behaviour)
  const coverageOriginal = conceptCoverage(contentTerms(rawQuestion), THEFT_DOC);
  const candidateOriginal = { ...syntheticCandidate, coverage: coverageOriginal };
  const { confidence: confOriginal, signals: sigA } = scoreConfidence(
    [candidateOriginal],
    ctx,
  );

  // Scenario B: coverage computed from expanded bm25Query (new behaviour)
  const coverageExpanded = conceptCoverage(contentTerms(expanded), THEFT_DOC);
  const candidateExpanded = { ...syntheticCandidate, coverage: coverageExpanded };
  const { confidence: confExpanded, signals: sigB } = scoreConfidence(
    [candidateExpanded],
    ctx,
  );

  console.log(`     Coverage original : ${coverageOriginal}`);
  console.log(`     Coverage expanded : ${coverageExpanded}`);
  console.log(`     Confidence (original coverage) : ${confOriginal.toFixed(4)}`);
  console.log(`     Confidence (expanded coverage) : ${confExpanded.toFixed(4)}`);
  console.log(`     Coverage weight in CONFIDENCE_WEIGHTS: ${CONFIG.CONFIDENCE_WEIGHTS.coverage}`);

  assert(
    confExpanded > confOriginal,
    `Confidence is strictly higher with expanded coverage (${confOriginal.toFixed(4)} → ${confExpanded.toFixed(4)})`,
  );

  const expectedLift = CONFIG.CONFIDENCE_WEIGHTS.coverage * (coverageExpanded - coverageOriginal);
  const actualLift = confExpanded - confOriginal;

  console.log(`     Expected lift from coverage alone : ${expectedLift.toFixed(4)}`);
  console.log(`     Actual lift                       : ${actualLift.toFixed(4)}`);

  assert(
    Math.abs(actualLift - expectedLift) < 0.001,
    "Confidence lift equals CONFIDENCE_WEIGHTS.coverage × Δcoverage (no side-effects)",
  );

  assert(
    confExpanded < CONFIG.HIGH_CONFIDENCE,
    `Confidence after fix (${confExpanded.toFixed(4)}) remains below HIGH_CONFIDENCE (${CONFIG.HIGH_CONFIDENCE}) — gate still active`,
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   Section 4: Unrelated queries — no unjustifiable coverage inflation
   ───────────────────────────────────────────────────────────────────────── */
section("4. Unrelated queries — no unjustifiable coverage inflation");

{
  // A question about causing hurt that has no synonym expansion toward theft.
  const hurQuestion = "What constitutes voluntarily causing hurt?";
  const hurExpanded = expandQuery(hurQuestion);

  const hurTermsOriginal = contentTerms(hurQuestion);
  const hurTermsExpanded = contentTerms(hurExpanded);

  console.log(`     Hurt question original terms : [${hurTermsOriginal.join(", ")}]`);
  console.log(`     Hurt question expanded terms : [${hurTermsExpanded.join(", ")}]`);

  // If no synonym expansion occurred the terms should be the same
  const noExpansion = hurExpanded === hurQuestion.trim();
  const expansionHappened = !noExpansion;

  if (noExpansion) {
    assert(
      hurTermsExpanded.length === hurTermsOriginal.length,
      "No synonym expansion → term count unchanged for hurting question",
    );
  } else {
    // Even if some expansion occurred, it must not introduce theft vocabulary
    assert(
      !hurTermsExpanded.includes("theft"),
      'Hurt-question expansion does NOT inject "theft" as a coverage term',
    );
    console.log(
      `     (Note: some expansion did occur for hurt query: "${hurExpanded}")`,
    );
  }

  // Coverage of Theft doc using hurt-question terms should be lower than
  // coverage of Theft doc using theft-question expanded terms.
  const hurtCoverageOnTheft = conceptCoverage(hurTermsExpanded, THEFT_DOC);
  const stealCoverageOnTheft = conceptCoverage(
    contentTerms(expandQuery("What happens when someone is caught stealing?")),
    THEFT_DOC,
  );

  console.log(`     Hurt-question coverage on Theft doc  : ${hurtCoverageOnTheft}`);
  console.log(`     Steal-question coverage on Theft doc : ${stealCoverageOnTheft}`);

  assert(
    hurtCoverageOnTheft === null ||
      stealCoverageOnTheft === null ||
      hurtCoverageOnTheft <= stealCoverageOnTheft,
    "Theft doc coverage is not higher for a hurt-question than for a stealing-question",
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   Section 5: Queries with no synonym expansion — behaviour unchanged
   ───────────────────────────────────────────────────────────────────────── */
section("5. No-expansion queries — contentTerms unchanged");

{
  // A statutory-language question where expandQuery adds nothing.
  const statQ = "What is the definition of theft in the Bharatiya Nyaya Sanhita?";
  const expanded = expandQuery(statQ);

  const terms = contentTerms(statQ);
  const termsExp = contentTerms(expanded);

  console.log(`     Statutory question expanded: "${expanded}"`);
  console.log(`     Terms (original): [${terms.join(", ")}]`);
  console.log(`     Terms (expanded): [${termsExp.join(", ")}]`);

  // Either no expansion at all, or any extra terms are a strict superset.
  assert(
    terms.every((t) => termsExp.includes(t)),
    "All original terms still present in expanded terms (no term removal)",
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   Section 6: Confidence gate — insufficient evidence still returns low score
   ───────────────────────────────────────────────────────────────────────── */
section("6. Confidence gate — low-evidence queries stay below HIGH_CONFIDENCE");

{
  // A candidate with very low semantic score, high keyword rank, and low coverage.
  // Represents an irrelevant document that happened to match a keyword.
  const weakCandidate = {
    documentId: "bns-2023-section-1",
    rawSemanticScore: 0.20,
    semanticScore: 0.20,
    semanticRank: 20,
    rawKeywordScore: 1.0,
    keywordScore: 0.3,
    keywordRank: 8,
    explicitSectionMatch: false,
    queryType: "general",
    result: {
      documentId: "bns-2023-section-1",
      title: "Short title",
      text: "This Act may be called the Bharatiya Nyaya Sanhita, 2023.",
    },
    hybridScore: 0.15,
    coverage: conceptCoverage(
      contentTerms(expandQuery("xyzunknownlegalterm")),
      { title: "Short title", text: "This Act may be called the Bharatiya Nyaya Sanhita, 2023." },
    ),
  };

  const { confidence: weakConf, signals: weakSig } = scoreConfidence(
    [weakCandidate],
    {
      queryProfile: { type: "general", semanticWeight: 0.7, keywordWeight: 0.3 },
      candidateLimit: 20,
      mode: "none",
      target: { found: false, documentId: null, sectionNumber: null },
    },
  );

  console.log(`     Weak candidate confidence: ${weakConf.toFixed(4)}`);
  console.log(`     Signals: ${JSON.stringify(weakSig)}`);

  assert(
    weakConf < CONFIG.HIGH_CONFIDENCE,
    `Weak evidence query stays below HIGH_CONFIDENCE (${weakConf.toFixed(4)} < ${CONFIG.HIGH_CONFIDENCE})`,
  );

  assert(
    weakConf < 0.5,
    `Weak evidence query confidence is clearly low (${weakConf.toFixed(4)} < 0.5)`,
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   Section 7: BM25 integration — expanded query still improves keyword rank
   ───────────────────────────────────────────────────────────────────────── */
section("7. BM25 integration — expansion + coverage both work on same corpus");

{
  const q = "What happens when someone is caught stealing?";
  const expanded = expandQuery(q);

  const rawResults = searchBM25(q, 4);
  const expandedResults = searchBM25(expanded, 4);

  const rawTheftRank = rawResults.findIndex(
    (r) => r.documentId === "bns-2023-section-303",
  );
  const expandedTheftRank = expandedResults.findIndex(
    (r) => r.documentId === "bns-2023-section-303",
  );

  console.log(
    `     Raw BM25 results    : [${rawResults.map((r) => r.documentId).join(", ")}]`,
  );
  console.log(
    `     Expanded BM25 results: [${expandedResults.map((r) => r.documentId).join(", ")}]`,
  );
  console.log(
    `     Theft doc raw rank: ${rawTheftRank === -1 ? "not found" : rawTheftRank + 1}, expanded rank: ${expandedTheftRank === -1 ? "not found" : expandedTheftRank + 1}`,
  );

  assert(
    expandedTheftRank !== -1,
    "Theft doc appears in top-4 results for expanded query",
  );

  assert(
    rawTheftRank === -1 || expandedTheftRank <= rawTheftRank,
    "Theft doc rank with expansion is same or better than without",
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   Section 8: Regression — existing synonym-expansion tests still pass
   ───────────────────────────────────────────────────────────────────────── */
section("8. Regression — expandQuery() invariants still hold");

{
  const stealing = "What happens when someone is caught stealing?";
  const ex = expandQuery(stealing);

  assert(ex.startsWith(stealing), "Original question still preserved verbatim as prefix");
  assert(ex.includes("theft"), 'Expansion still adds "theft" for "stealing"');

  const stealingCount = (ex.match(/\bstealing\b/gi) || []).length;
  assert(stealingCount === 1, '"stealing" appears exactly once (no duplication)');

  // Idempotency: expanding twice must not add more terms
  const doubleExpanded = expandQuery(ex);
  assert(
    doubleExpanded === ex,
    "expandQuery is idempotent (double-expansion unchanged)",
  );

  assert(expandQuery("") === "", "Empty string returns empty string");
  assert(expandQuery(null) === null, "null returns null without throwing");
}

/* ─────────────────────────────────────────────────────────────────────────
   Section 9: __internal exports unchanged (API surface regression)
   ───────────────────────────────────────────────────────────────────────── */
section("9. Regression — __internal exports unchanged");

{
  const svc = require("./src/rag/hybridRetrievalService");
  assert(typeof svc.hybridSearchWithConfidence === "function",
    "hybridSearchWithConfidence exported");
  assert(typeof svc.hybridSearch === "function",
    "hybridSearch exported");
  assert(typeof svc.initializeKeywordSearch === "function",
    "initializeKeywordSearch exported");
  assert(typeof svc.__internal.scoreConfidence === "function",
    "__internal.scoreConfidence exported");
  assert(typeof svc.__internal.contentTerms === "function",
    "__internal.contentTerms exported");
  assert(typeof svc.__internal.conceptCoverage === "function",
    "__internal.conceptCoverage exported");
  assert(typeof svc.__internal.CONFIG === "object",
    "__internal.CONFIG exported");
  assert(
    svc.__internal.CONFIG.HIGH_CONFIDENCE === 0.6,
    `HIGH_CONFIDENCE is still 0.6 (not lowered)`,
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   Results
   ───────────────────────────────────────────────────────────────────────── */
console.log("\n" + "═".repeat(64));
console.log(`  Tests passed : ${passed}`);
console.log(`  Tests failed : ${failed}`);

if (failed > 0) {
  console.error("\nFailed tests:");
  failures.forEach((f) => console.error(`  ✗  ${f}`));
  process.exit(1);
} else {
  console.log("\n  All tests passed ✓");
  process.exit(0);
}
