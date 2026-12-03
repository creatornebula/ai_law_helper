"use strict";

/**
 * runEvaluation56.js
 *
 * Retrieval-only evaluation runner for legalQuestions56.json.
 * Uses real Qdrant (for semantic retrieval) and the BM25 index.
 * Does NOT call Ollama — no generation is performed.
 *
 * Outputs results to evaluationResults56.json (never overwrites
 * evaluationResults.json or evaluationResults.backup.json).
 *
 * Metrics computed:
 *   Gate performance (answer/fallback classification):
 *     TP, FP, TN, FN, Precision, Recall, FPR, FNR, Accuracy
 *   Section-retrieval relevance (separate measurement):
 *     relevant@3, relevant@5 — fraction of positive queries where
 *     an expected section appears in the top-3 or top-5 results.
 *
 * Usage:
 *   node backend/evaluation/runEvaluation56.js
 */

const fs = require("fs");
const path = require("path");

const {
  hybridSearchWithConfidence,
} = require("../src/rag/hybridRetrievalService");

const { initializeLegalData } = require("../src/rag/legalDataRuntime");

// ── Paths ─────────────────────────────────────────────────────────────────────

const DATASET_PATH  = path.join(__dirname, "legalQuestions56.json");
const OUTPUT_PATH   = path.join(__dirname, "evaluationResults56.json");
const EXISTING_20   = path.join(__dirname, "evaluationResults.json");
const BACKUP_20     = path.join(__dirname, "evaluationResults.backup.json");

// ── Safety guard ──────────────────────────────────────────────────────────────

if (fs.existsSync(OUTPUT_PATH)) {
  const ts = new Date().toISOString().replace(/[:.]/g, "-");
  const backupPath = path.join(__dirname, `evaluationResults56.backup-${ts}.json`);
  fs.copyFileSync(OUTPUT_PATH, backupPath);
  console.log(`[SAFETY] Existing results backed up to: ${path.basename(backupPath)}`);
}

// Guard: never touch the 20-query results
if (!fs.existsSync(BACKUP_20)) {
  console.warn("[WARN] evaluationResults.backup.json not found. If you have a prior 20-query result, back it up before running this script.");
}

// ── Load dataset ──────────────────────────────────────────────────────────────

const dataset = JSON.parse(fs.readFileSync(DATASET_PATH, "utf8"));
console.log(`\nLoaded dataset: ${dataset.length} queries from ${path.basename(DATASET_PATH)}`);

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Extract section numbers from a list of retrieved documents.
 * Handles both retrieval documents (sectionNumber field on top level,
 * which is what canonicalToRetrievalDocument produces) and raw canonical
 * documents (section.number nested). Tries both.
 */
function extractSections(docs) {
  return docs.map(d => {
    if (d.sectionNumber) return String(d.sectionNumber);
    if (d.section?.number) return String(d.section.number);
    // Fall back to parsing documentId: bns-2023-section-303-subsection-1 → "303"
    const m = (d.documentId || "").match(/section-(\d+)/);
    return m ? m[1] : null;
  }).filter(Boolean);
}

/**
 * Check whether any of the expected sections appears in the top-N retrieved
 * section numbers.
 */
function isRelevantAtN(retrievedDocs, expectedSections, n) {
  if (!expectedSections || expectedSections.length === 0) return null; // not applicable
  const topN = extractSections(retrievedDocs.slice(0, n));
  return expectedSections.some(s => topN.includes(s));
}

/**
 * Safe division — returns null if denominator is 0.
 */
function safeDiv(num, den) {
  return den === 0 ? null : num / den;
}

function pct(ratio) {
  return ratio === null ? "N/A (denom=0)" : (ratio * 100).toFixed(2) + "%";
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function run() {
  await initializeLegalData();

  const results = [];
  let queryIndex = 0;

  for (const item of dataset) {
    queryIndex++;
    const prefix = `[${String(queryIndex).padStart(2, "0")}/${dataset.length}] ${item.id}`;
    console.log(`\n${prefix}`);
    console.log(`  Q: ${item.question}`);
    console.log(`  Category: ${item.category} | Expected: ${item.expected}`);

    const startMs = Date.now();
    let retrieved = [];
    let confidence = 0;
    let isConfident = false;
    let error = null;
    let signals = null;

    try {
      const searchResult = await hybridSearchWithConfidence(item.question, 5, {
        expandReferences: true,
      });

      retrieved   = searchResult.results   ?? [];
      confidence  = searchResult.confidence ?? 0;
      isConfident = searchResult.isConfident ?? false;
      signals     = searchResult.signals    ?? null;

    } catch (err) {
      error = err.message;
      console.error(`  ERROR: ${err.message}`);
    }

    const durationMs = Date.now() - startMs;

    // ── Gate outcome classification ──────────────────────────────────────────
    // The gate (isConfident) maps to answer/fallback behaviour.
    // expected="answer" means the gate SHOULD pass (isConfident=true).
    // expected="fallback" means the gate SHOULD block (isConfident=false).

    const gatePasses = isConfident;
    const expectedAnswer = item.expected === "answer";

    const isTP = expectedAnswer  &&  gatePasses;  // correct: allowed through
    const isFP = !expectedAnswer &&  gatePasses;  // wrong: should have been blocked
    const isTN = !expectedAnswer && !gatePasses;  // correct: blocked
    const isFN = expectedAnswer  && !gatePasses;  // wrong: should have been allowed

    const gateCorrect = isTP || isTN;

    // ── Retrieval relevance ──────────────────────────────────────────────────
    const relAt3 = isRelevantAtN(retrieved, item.expectedSections, 3);
    const relAt5 = isRelevantAtN(retrieved, item.expectedSections, 5);

    // Top-3 section numbers for display
    const topSections = extractSections(retrieved.slice(0, 5));

    // ── Log summary line ─────────────────────────────────────────────────────
    const gateLabel = isTP ? "TP" : isFP ? "FP" : isTN ? "TN" : isFN ? "FN" : "ERR";
    console.log(`  Confidence: ${confidence.toFixed(4)} | Gate: ${isConfident ? "PASS" : "BLOCK"} | Class: ${gateLabel} | CorrectGate: ${gateCorrect}`);
    console.log(`  TopSections: [${topSections.join(", ")}] | Rel@3: ${relAt3} | Rel@5: ${relAt5}`);

    results.push({
      // Identity
      id:            item.id,
      category:      item.category,
      question:      item.question,
      expected:      item.expected,
      expectedSections: item.expectedSections ?? [],
      reviewFlag:    item.reviewFlag ?? null,

      // Gate measurement
      confidence,
      isConfident,
      gatePasses,
      gateCorrect,
      classification: gateLabel, // TP/FP/TN/FN

      // Retrieval measurement
      retrievedCount:  retrieved.length,
      topSections,
      relevantAt3:     relAt3,
      relevantAt5:     relAt5,

      // Diagnostics
      signals,
      durationMs,
      error: error ?? null,
    });
  }

  // ── Aggregate metrics ─────────────────────────────────────────────────────

  const TP = results.filter(r => r.classification === "TP").length;
  const FP = results.filter(r => r.classification === "FP").length;
  const TN = results.filter(r => r.classification === "TN").length;
  const FN = results.filter(r => r.classification === "FN").length;
  const errors = results.filter(r => r.error).length;

  const precision = safeDiv(TP, TP + FP);
  const recall    = safeDiv(TP, TP + FN);
  const fpr       = safeDiv(FP, FP + TN);
  const fnr       = safeDiv(FN, FN + TP);
  const accuracy  = safeDiv(TP + TN, results.length);

  // Retrieval relevance — only for positive (expected=answer) queries where expectedSections is non-empty
  const positiveWithSections = results.filter(
    r => r.expected === "answer" && r.expectedSections.length > 0
  );
  const relAt3Count = positiveWithSections.filter(r => r.relevantAt3 === true).length;
  const relAt5Count = positiveWithSections.filter(r => r.relevantAt5 === true).length;
  const retrievalPrecisionAt3 = safeDiv(relAt3Count, positiveWithSections.length);
  const retrievalPrecisionAt5 = safeDiv(relAt5Count, positiveWithSections.length);

  // Category breakdown
  const categories = {};
  for (const r of results) {
    const cat = r.category;
    if (!categories[cat]) categories[cat] = { total: 0, gateCorrect: 0, TP: 0, FP: 0, TN: 0, FN: 0 };
    categories[cat].total++;
    if (r.gateCorrect) categories[cat].gateCorrect++;
    categories[cat][r.classification]++;
  }

  // Margin analysis — queries near the gate threshold
  const GATE = 0.60;
  const MARGIN = 0.10;
  const nearGate = results
    .filter(r => Math.abs(r.confidence - GATE) <= MARGIN)
    .sort((a, b) => a.confidence - b.confidence)
    .map(r => ({
      id: r.id,
      expected: r.expected,
      classification: r.classification,
      confidence: r.confidence,
      distanceFromGate: (r.confidence - GATE).toFixed(4),
    }));

  // ── Console report ────────────────────────────────────────────────────────

  console.log("\n\n==================================================");
  console.log("56-QUERY EVALUATION — RESULTS");
  console.log("==================================================");

  console.log("\n── Gate Performance (answer/fallback classification) ──");
  console.log(`  TP (correct pass)   : ${TP}`);
  console.log(`  FP (false positive) : ${FP}   ← MUST be 0 for a legal assistant`);
  console.log(`  TN (correct block)  : ${TN}`);
  console.log(`  FN (false negative) : ${FN}`);
  console.log(`  Errors              : ${errors}`);
  console.log(`  Precision  = TP/(TP+FP) = ${pct(precision)}`);
  console.log(`  Recall     = TP/(TP+FN) = ${pct(recall)}`);
  console.log(`  FPR        = FP/(FP+TN) = ${pct(fpr)}`);
  console.log(`  FNR        = FN/(FN+TP) = ${pct(fnr)}`);
  console.log(`  Accuracy   = (TP+TN)/N  = ${pct(accuracy)}`);

  console.log("\n── Section-Retrieval Relevance (independent of gate) ──");
  console.log(`  Positive queries with sections : ${positiveWithSections.length}`);
  console.log(`  Relevant@3                     : ${relAt3Count}/${positiveWithSections.length} = ${pct(retrievalPrecisionAt3)}`);
  console.log(`  Relevant@5                     : ${relAt5Count}/${positiveWithSections.length} = ${pct(retrievalPrecisionAt5)}`);

  console.log("\n── Category Breakdown ──");
  console.log("  Category              | Total | TP  | FP  | TN  | FN  | Accuracy");
  console.log("  ──────────────────────|──────|─────|─────|─────|─────|──────────");
  for (const [cat, stats] of Object.entries(categories).sort()) {
    const acc = safeDiv(stats.gateCorrect, stats.total);
    console.log(
      `  ${cat.padEnd(22)}|  ${String(stats.total).padStart(3)} | ${String(stats.TP).padStart(3)} | ${String(stats.FP).padStart(3)} | ${String(stats.TN).padStart(3)} | ${String(stats.FN).padStart(3)} | ${pct(acc)}`
    );
  }

  console.log("\n── Queries Near Confidence Gate (±0.10 of 0.60) ──");
  if (nearGate.length === 0) {
    console.log("  None within ±0.10 of gate");
  } else {
    console.log("  ID                               | Expected | Class | Confidence | Distance");
    for (const q of nearGate) {
      console.log(
        `  ${q.id.padEnd(33)}| ${q.expected.padEnd(9)}| ${q.classification}     | ${q.confidence.toFixed(4)}     | ${q.distanceFromGate}`
      );
    }
  }

  // ── Failure analysis ───────────────────────────────────────────────────────
  const failures = results.filter(r => !r.gateCorrect && !r.error);
  if (failures.length > 0) {
    console.log(`\n── Misclassified Queries (${failures.length}) ──`);
    for (const f of failures) {
      console.log(`  ${f.classification} | ${f.id} | confidence=${f.confidence.toFixed(4)} | expected=${f.expected}`);
      console.log(`    Top sections: [${f.topSections.join(", ")}]`);
      if (f.reviewFlag) console.log(`    Flag: ${f.reviewFlag}`);
    }
  } else {
    console.log("\n── No misclassifications ──");
  }

  // ── Review flags ──────────────────────────────────────────────────────────
  const flagged = results.filter(r => r.reviewFlag);
  if (flagged.length > 0) {
    console.log(`\n── Queries With Review Flags (${flagged.length}) ──`);
    for (const f of flagged) {
      console.log(`  ${f.id} | class=${f.classification} | conf=${f.confidence.toFixed(4)}`);
      console.log(`    Flag: ${f.reviewFlag}`);
    }
  }

  // ── Write output ──────────────────────────────────────────────────────────
  const output = {
    meta: {
      runDate:     new Date().toISOString(),
      datasetFile: "legalQuestions56.json",
      totalQueries: results.length,
      gate: {
        threshold:  0.60,
        TP, FP, TN, FN,
        precision:  precision !== null ? +precision.toFixed(6) : null,
        recall:     recall    !== null ? +recall.toFixed(6)    : null,
        fpr:        fpr       !== null ? +fpr.toFixed(6)       : null,
        fnr:        fnr       !== null ? +fnr.toFixed(6)       : null,
        accuracy:   accuracy  !== null ? +accuracy.toFixed(6)  : null,
      },
      retrieval: {
        positiveQueriesWithSections: positiveWithSections.length,
        relevantAt3: relAt3Count,
        relevantAt5: relAt5Count,
        precisionAt3: retrievalPrecisionAt3 !== null ? +retrievalPrecisionAt3.toFixed(6) : null,
        precisionAt5: retrievalPrecisionAt5 !== null ? +retrievalPrecisionAt5.toFixed(6) : null,
      },
      categoryBreakdown: categories,
      nearGateQueries: nearGate,
      errorCount: errors,
    },
    results,
  };

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2), "utf8");
  console.log(`\n[OUTPUT] Results written to: ${OUTPUT_PATH}`);
  console.log(`[SAFETY] Original evaluationResults.json was NOT modified.`);

  if (errors > 0) {
    console.warn(`\n[WARN] ${errors} query/queries errored. Check 'error' field in results.`);
  }
}

run().catch(err => {
  console.error("Evaluation failed:", err);
  process.exit(1);
});
