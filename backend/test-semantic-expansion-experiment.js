"use strict";

/**
 * Controlled three-condition semantic expansion experiment.
 *
 * Conditions:
 *   BASELINE       — original question for both BM25 and semantic retrieval
 *   BM25_EXPANDED  — original for semantic, expanded for BM25 (current post-fix design)
 *   FULL_EXPANDED  — expanded query for both BM25 and semantic retrieval
 *
 * Run with (Qdrant and Ollama must be running):
 *   node backend/test-semantic-expansion-experiment.js
 *
 * NO generation calls are made.  Retrieval-only measurements.
 * Exit 0 = all measurement gates passed (see IMPLEMENTATION GATES at bottom).
 * Exit 1 = one or more gates failed.
 */

require("dotenv").config({ path: "backend/.env" });

const { initializeLegalData }    = require("./src/rag/legalDataRuntime");
const { retrieveLegalDocuments } = require("./src/rag/retrievalService");
const { searchBM25 }             = require("./src/rag/bm25Service");
const {
  __internal: { scoreConfidence, contentTerms, conceptCoverage, CONFIG },
} = require("./src/rag/hybridRetrievalService");
const { expandQuery } = require("./src/preprocessing/queryExpander");

/* ─────────────────────────────────────────────────────────────────────────
   Constants
   ───────────────────────────────────────────────────────────────────────── */

const CANDIDATE_LIMIT = 20;
const RESULT_LIMIT    = 5;
const RRF_K           = 60;
const HIGH_CONFIDENCE = CONFIG.HIGH_CONFIDENCE; // 0.60

/* ─────────────────────────────────────────────────────────────────────────
   Test queries
   ───────────────────────────────────────────────────────────────────────── */

const QUERIES = [
  {
    label: "Q1-stealing",
    question: "What happens when someone is caught stealing?",
    expectedSection: "303",
    description: "Colloquial theft query — the failing case",
  },
  {
    label: "Q2-s303",
    question: "What is theft under BNS Section 303?",
    expectedSection: "303",
    description: "Statutory + explicit section reference — baseline correctness",
  },
  {
    label: "Q3-hurt",
    question: "What does BNS say about voluntarily causing hurt upon grave and sudden provocation?",
    expectedSection: "122",
    description: "Statutory query, no section ref — must not regress",
  },
  {
    label: "Q4-civil",
    question: "Can the court award damages for breach of contract under BNS?",
    expectedSection: null,
    description: "Civil law — must trigger fallback (gate: isConfident must be false in ALL conditions)",
  },
];

/* ─────────────────────────────────────────────────────────────────────────
   Scoring helpers (mirrors hybridRetrievalService internals exactly)
   ───────────────────────────────────────────────────────────────────────── */

function normalizeScores(arr) {
  const max = arr.reduce((m, r) => Math.max(m, r.score), 0);
  return arr.map(r => ({ ...r, normalizedScore: max > 0 ? r.score / max : 0 }));
}

function rrfScore(semRank, kwRank) {
  return (semRank ? 1 / (RRF_K + semRank) : 0) +
         (kwRank  ? 1 / (RRF_K + kwRank)  : 0);
}

function isRelevant(sem, kw) {
  return sem >= 0.55 || kw >= 8 || (sem >= 0.35 && kw >= 2);
}

/* ─────────────────────────────────────────────────────────────────────────
   Single condition runner
   ───────────────────────────────────────────────────────────────────────── */

async function runCondition(condLabel, semInput, kwInput, targetSection = null) {
  const t0 = Date.now();

  // Semantic retrieval
  const tSem0 = Date.now();
  const semRaw = await retrieveLegalDocuments(semInput, CANDIDATE_LIMIT);
  const semMs  = Date.now() - tSem0;

  // Keyword retrieval
  const tKw0 = Date.now();
  const kwRaw  = searchBM25(kwInput, CANDIDATE_LIMIT);
  const kwMs   = Date.now() - tKw0;

  // Merge into combined map
  const semN = normalizeScores(semRaw.map((r, i) => ({
    documentId: r.documentId, score: r.score, semRank: i + 1, result: r,
  })));
  const kwN  = normalizeScores(kwRaw.map((r, i) => ({
    documentId: r.documentId, score: r.score, kwRank: i + 1, result: r.document,
  })));

  const combined = new Map();
  // Use field names that scoreConfidence() reads internally:
  // rawSemanticScore, semanticRank, rawKeywordScore, keywordRank
  semN.forEach(item => combined.set(item.documentId, {
    documentId:       item.documentId,
    rawSemanticScore: item.score,
    semanticRank:     item.semRank,
    rawKeywordScore:  0,
    keywordRank:      null,
    explicitSectionMatch: false,
    result:           item.result,
  }));
  kwN.forEach(item => {
    const ex = combined.get(item.documentId);
    if (ex) {
      ex.rawKeywordScore = item.score;
      ex.keywordRank     = item.kwRank;
    } else {
      combined.set(item.documentId, {
        documentId:       item.documentId,
        rawSemanticScore: 0,
        semanticRank:     null,
        rawKeywordScore:  item.score,
        keywordRank:      item.kwRank,
        explicitSectionMatch: false,
        result:           item.result,
      });
    }
  });

  // Coverage terms derived from kwInput (same source as BM25)
  const queryTerms = contentTerms(kwInput);

  // Score and rank — use corrected field names in accessors too
  const scoredAll = Array.from(combined.values())
    .filter(d => isRelevant(d.rawSemanticScore, d.rawKeywordScore))
    .map(d => ({
      ...d,
      hybridScore: rrfScore(d.semanticRank, d.keywordRank),
      coverage:    conceptCoverage(queryTerms, d.result),
    }))
    .sort((a, b) => b.hybridScore - a.hybridScore);

  const scored = scoredAll.slice(0, RESULT_LIMIT);
  const top = scored[0] || null;

  // Find best semantic rank for the target section (across ALL scored candidates, not just top-5)
  let targetDocSemRank = null;
  if (targetSection) {
    const targetDocs = scoredAll.filter(d => d.result && String(d.result.sectionNumber) === String(targetSection));
    if (targetDocs.length > 0) {
      const bestSemRank = Math.min(...targetDocs.map(d => d.semanticRank ?? 999));
      targetDocSemRank = bestSemRank < 999 ? bestSemRank : null;
    }
  }

  // scoreConfidence() reads rawSemanticScore, semanticRank, keywordRank, coverage,
  // hybridScore, explicitSectionMatch from each candidate — all now correctly set.
  const { confidence, signals } = scoreConfidence(scored, {
    queryProfile: { type: "general", semanticWeight: 0.7, keywordWeight: 0.3 },
    candidateLimit: CANDIDATE_LIMIT,
    mode: "none",
    target: { found: false, documentId: null, sectionNumber: null },
  });

  return {
    condLabel,
    semInput: semInput.length > 80 ? semInput.slice(0, 77) + "..." : semInput,
    confidence: confidence.toFixed(4),
    isConfident: confidence >= HIGH_CONFIDENCE,
    topDoc: top ? top.documentId : "none",
    topSection: top && top.result ? (top.result.sectionNumber || "?") : "?",
    topSemRank: top ? top.semanticRank : null,
    topKwRank:  top ? top.keywordRank  : null,
    rawSem: top ? top.rawSemanticScore.toFixed(4) : "0",
    coverage: top ? (top.coverage != null ? top.coverage.toFixed(3) : "null") : "null",
    targetDocSemRank,   // semantic rank of the target section (null if not applicable or not found)
    signals: {
      sem: signals.semantic.toFixed(4),
      agr: signals.agreement.toFixed(4),
      sep: signals.separation.toFixed(4),
      exp: signals.explicit.toFixed(4),
      coh: signals.coherence.toFixed(4),
      cov: signals.coverage.toFixed(4),
    },
    topDocs: scored.map((d, i) => ({
      rank: i + 1,
      id: d.documentId,
      sec: d.result ? (d.result.sectionNumber || "?") : "?",
      semR: d.semanticRank ?? "-",
      kwR:  d.keywordRank  ?? "-",
      rawSem: d.rawSemanticScore.toFixed(4),
      cov: d.coverage != null ? d.coverage.toFixed(3) : "null",
    })),
    verifiedCount: semRaw.length,
    latency: { semMs, kwMs, totalMs: Date.now() - t0 },
  };
}

/* ─────────────────────────────────────────────────────────────────────────
   Main
   ───────────────────────────────────────────────────────────────────────── */

async function main() {
  console.log("Initialising legal data (BM25 + document repository)...");
  await initializeLegalData();
  console.log("Ready.\n");

  const allResults = [];

  for (const { label, question, expectedSection, description } of QUERIES) {
    const expanded = expandQuery(question);
    console.log(`\n${"═".repeat(72)}`);
    console.log(`${label}  —  ${description}`);
    console.log(`Original : "${question}"`);
    console.log(`Expanded : "${expanded}"`);

    const c1 = await runCondition("BASELINE",      question, question, expectedSection);
    const c2 = await runCondition("BM25_EXPANDED", question, expanded, expectedSection);
    const c3 = await runCondition("FULL_EXPANDED",  expanded, expanded, expectedSection);

    for (const c of [c1, c2, c3]) {
      console.log(`\n  ┌─ [${c.condLabel.padEnd(14)}]  conf=${c.confidence}  ${c.isConfident ? "✓ PASS" : "✗ FAIL"}`);
      console.log(`  │  top: ${c.topDoc}  (sec=${c.topSection})  semRank=${c.topSemRank ?? "-"}  rawSem=${c.rawSem}  cov=${c.coverage}`);
      const tgt = c.targetDocSemRank != null ? `targetSec(${expectedSection})SemRank=${c.targetDocSemRank}` : "";
      if (tgt) console.log(`  │  ${tgt}`);
      console.log(`  │  signals: sem=${c.signals.sem} agr=${c.signals.agr} sep=${c.signals.sep} exp=${c.signals.exp} coh=${c.signals.coh} cov=${c.signals.cov}`);
      console.log(`  │  latency: embed=${c.latency.semMs}ms bm25=${c.latency.kwMs}ms total=${c.latency.totalMs}ms  verified=${c.verifiedCount}`);
      c.topDocs.forEach(d => console.log(`  │    ${d.rank}. ${d.id}  sec=${d.sec}  semR=${d.semR} kwR=${d.kwR}  rawSem=${d.rawSem}  cov=${d.cov}`));
      console.log("  └─");
    }

    // Per-query delta table
    console.log(`\n  Δ signals vs BASELINE:`);
    console.log(`  ${"Condition".padEnd(16)} ${"Δconf".padEnd(8)} ${"Δsem".padEnd(8)} ${"Δagr".padEnd(8)} ${"Δcov".padEnd(8)} semRank1→3`);
    for (const c of [c2, c3]) {
      const dc   = (parseFloat(c.confidence) - parseFloat(c1.confidence)).toFixed(4);
      const dsem = (parseFloat(c.signals.sem) - parseFloat(c1.signals.sem)).toFixed(4);
      const dagr = (parseFloat(c.signals.agr) - parseFloat(c1.signals.agr)).toFixed(4);
      const dcov = (parseFloat(c.signals.cov) - parseFloat(c1.signals.cov)).toFixed(4);
      const semDelta = `${c1.topSemRank ?? "-"}→${c.topSemRank ?? "-"}`;
      console.log(`  ${c.condLabel.padEnd(16)} ${dc.padEnd(8)} ${dsem.padEnd(8)} ${dagr.padEnd(8)} ${dcov.padEnd(8)} ${semDelta}`);
    }

    allResults.push({ label, question, expanded, expectedSection, c1, c2, c3 });
  }

  /* ── Summary table ─────────────────────────────────────────────────────── */
  console.log(`\n${"═".repeat(72)}`);
  console.log("SUMMARY TABLE");
  console.log(`${"═".repeat(72)}`);
  console.log(
    `${"Label".padEnd(13)} ${"Condition".padEnd(16)} ${"Conf".padEnd(7)} ${"Gate".padEnd(6)} ${"semRank".padEnd(9)} ${"Top section".padEnd(12)} Top doc (last 35 chars)`,
  );
  console.log("─".repeat(105));
  for (const { label, c1, c2, c3 } of allResults) {
    for (const c of [c1, c2, c3]) {
      console.log(
        `${label.padEnd(13)} ${c.condLabel.padEnd(16)} ${c.confidence.padEnd(7)} ${(c.isConfident ? "PASS" : "FAIL").padEnd(6)} ${String(c.topSemRank ?? "-").padEnd(9)} ${c.topSection.padEnd(12)} ${(c.topDoc || "none").slice(-35)}`,
      );
    }
  }

  /* ── Implementation gates ──────────────────────────────────────────────── */
  console.log(`\n${"═".repeat(72)}`);
  console.log("IMPLEMENTATION GATES (Condition 3 / FULL_EXPANDED)");
  console.log(`${"═".repeat(72)}`);

  const gateResults = [];

  // Gate 1: Q1 best semantic rank for Section 303 improves under FULL_EXPANDED vs BASELINE.
  // We use targetDocSemRank — the best semantic rank of ANY Section-303 document found in the
  // scored set — rather than topSemRank (which is the rank of whichever doc wins hybrid scoring,
  // a different document in each condition, making topSemRank comparisons apples-to-oranges).
  const q1 = allResults.find(r => r.label === "Q1-stealing");
  const q1BaseTargetRank = q1 ? q1.c1.targetDocSemRank : null;
  const q1FullTargetRank = q1 ? q1.c3.targetDocSemRank : null;
  const gate1 = q1FullTargetRank != null && (q1BaseTargetRank == null || q1FullTargetRank < q1BaseTargetRank);
  gateResults.push({ label: "Gate 1: Q1 Section-303 semantic rank improves (FULL_EXPANDED)", pass: gate1,
    detail: `baseline sec-303 semRank=${q1BaseTargetRank ?? "not-in-scored"}, full_expanded sec-303 semRank=${q1FullTargetRank ?? "not-in-scored"}` });

  // Gate 2: Q4 (civil law) isConfident is false in ALL conditions
  const q4 = allResults.find(r => r.label === "Q4-civil");
  const gate2 = q4 && !q4.c1.isConfident && !q4.c2.isConfident && !q4.c3.isConfident;
  gateResults.push({ label: "Gate 2: Q4 civil law fallback in ALL conditions", pass: !!gate2,
    detail: `c1=${q4 ? (q4.c1.isConfident ? "PASS(BAD)" : "FAIL(OK)") : "?"}  c2=${q4 ? (q4.c2.isConfident ? "PASS(BAD)" : "FAIL(OK)") : "?"}  c3=${q4 ? (q4.c3.isConfident ? "PASS(BAD)" : "FAIL(OK)") : "?"}` });

  // Gate 3: Q2 and Q3 top section unchanged and confidence not lower under FULL_EXPANDED
  const q2 = allResults.find(r => r.label === "Q2-s303");
  const q3 = allResults.find(r => r.label === "Q3-hurt");
  const gate3_q2 = q2 && q2.c3.topSection === q2.c1.topSection && parseFloat(q2.c3.confidence) >= parseFloat(q2.c1.confidence) - 0.02;
  const gate3_q3 = q3 && q3.c3.topSection === q3.c1.topSection && parseFloat(q3.c3.confidence) >= parseFloat(q3.c1.confidence) - 0.02;
  const gate3 = gate3_q2 && gate3_q3;
  gateResults.push({ label: "Gate 3: Q2+Q3 top section unchanged, confidence not lower", pass: !!gate3,
    detail: `Q2 sec: ${q2 ? q2.c1.topSection + "→" + q2.c3.topSection : "?"}  Q3 sec: ${q3 ? q3.c1.topSection + "→" + q3.c3.topSection : "?"}` });

  // Gate 4: Embedding latency increase < 2000ms (covers warm model variation)
  const q1semLatBase = q1 ? q1.c1.latency.semMs : 0;
  const q1semLatFull = q1 ? q1.c3.latency.semMs : 0;
  const gate4 = Math.abs(q1semLatFull - q1semLatBase) < 2000;
  gateResults.push({ label: "Gate 4: Embedding latency increase < 2000ms", pass: gate4,
    detail: `baseline=${q1semLatBase}ms, full_expanded=${q1semLatFull}ms, Δ=${q1semLatFull - q1semLatBase}ms` });

  let allGatesPassed = true;
  for (const g of gateResults) {
    console.log(`  ${g.pass ? "✓" : "✗"}  ${g.label}`);
    console.log(`       ${g.detail}`);
    if (!g.pass) allGatesPassed = false;
  }

  console.log();
  if (allGatesPassed) {
    console.log("  ✓  All gates passed — FULL_EXPANDED implementation is safe to proceed.");
    console.log("     Change: pass bm25Query to retrieveLegalDocuments() in hybridRetrievalService.js L613.");
  } else {
    console.log("  ✗  One or more gates failed — do NOT implement FULL_EXPANDED.");
    console.log("     Review the failed gate details above before proceeding.");
  }

  process.exit(allGatesPassed ? 0 : 1);
}

main().catch(err => { console.error(err); process.exit(1); });
