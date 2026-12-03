"use strict";

/**
 * Regression audit: four cases for FULL_EXPANDED implementation.
 * Read-only, retrieval-only (no generation calls).
 * Run: node backend/test-regression-audit.js
 */

require("dotenv").config({ path: "backend/.env" });

const { initializeLegalData }    = require("./src/rag/legalDataRuntime");
const { hybridSearchWithConfidence } = require("./src/rag/hybridRetrievalService");
const { expandQuery }            = require("./src/preprocessing/queryExpander");

const HIGH_CONFIDENCE = 0.60;

const CASES = [
  {
    id: "A",
    label: "Exact statutory reference",
    question: "What is theft under BNS Section 303?",
    targetSection: "303",
    expectConfident: true,
    expectTopSection: "303",
    expectFallback: false,
  },
  {
    id: "B",
    label: "Colloquial question",
    question: "What happens when someone is caught stealing?",
    targetSection: "303",
    expectConfident: null, // may or may not pass gate — record as-is
    expectTopSection: "303",
    expectFallback: null, // record actual
  },
  {
    id: "C",
    label: "Different legal concept",
    question: "What does BNS say about voluntarily causing hurt upon grave and sudden provocation?",
    targetSection: "122",
    expectConfident: true,
    expectTopSection: "122",
    expectFallback: false,
  },
  {
    id: "D",
    label: "Unrelated / unsupported question",
    question: "Can the court award damages for breach of contract under BNS?",
    targetSection: null,
    expectConfident: false,
    expectTopSection: null, // not applicable — civil concept outside BNS
    expectFallback: true,
  },
];

function targetRank(results, section) {
  if (!section) return null;
  const idx = results.findIndex(
    (r) => String(r.sectionNumber || "") === String(section)
  );
  return idx === -1 ? null : idx + 1;
}

function fmt(v, d = 4) {
  if (v == null) return "—";
  if (typeof v === "number") return v.toFixed(d);
  return String(v);
}

async function runCase(c) {
  const expanded = expandQuery(c.question);
  const t0 = Date.now();
  const { results, confidence, isConfident, diagnostics } =
    await hybridSearchWithConfidence(c.question, 5);
  const latency = Date.now() - t0;

  const verifiedCount = results.filter(
    (r) => r.verificationStatus === "verified"
  ).length;

  const topSection = results[0] ? String(results[0].sectionNumber || "?") : "—";
  const topId      = results[0] ? results[0].documentId : "—";

  const tgtRank = targetRank(results, c.targetSection);

  // Top-5 table
  const top5 = results.slice(0, 5).map((r, i) => ({
    rank: i + 1,
    section: String(r.sectionNumber || "?"),
    id: (r.documentId || "?").slice(-40),
    semScore: fmt(r.semanticScore),
    kwScore: fmt(r.keywordScore),
    verified: r.verificationStatus === "verified",
  }));

  // Gate evaluation
  const gateLabel = isConfident ? "PASS (≥0.60)" : "FAIL (<0.60)";

  // Assertion outcomes
  const assertions = [];
  if (c.expectConfident === true) {
    const ok = isConfident;
    assertions.push({ desc: "Confidence gate passes", ok });
  }
  if (c.expectConfident === false) {
    const ok = !isConfident;
    assertions.push({ desc: "Confidence gate fires (fallback)", ok });
  }
  if (c.expectTopSection) {
    const ok = topSection === String(c.targetSection);
    assertions.push({ desc: `Top section is ${c.targetSection}`, ok });
  }

  return {
    id: c.id,
    label: c.label,
    question: c.question,
    expanded: expanded === c.question ? "(no expansion)" : expanded,
    confidence: fmt(confidence),
    isConfident,
    gateLabel,
    topSection,
    topId,
    tgtRank,
    verifiedCount,
    semanticCandidates: diagnostics.semanticCandidates,
    keywordCandidates: diagnostics.keywordCandidates,
    fusedCandidates: diagnostics.fusedCandidates,
    afterRelevanceFilter: diagnostics.afterRelevanceFilter,
    shortcutApplied: diagnostics.shortcutApplied,
    confidenceCap: diagnostics.confidenceCap,
    signals: diagnostics.signals,
    top5,
    latencyMs: latency,
    assertions,
    fallbackReason: isConfident ? null : "low_confidence",
    generationRan: false, // retrieval-only audit
  };
}

async function main() {
  console.log("Loading legal data...");
  await initializeLegalData();
  console.log("Ready.\n");

  const results = [];
  for (const c of CASES) {
    process.stdout.write(`Running Case ${c.id} — ${c.label}... `);
    const r = await runCase(c);
    results.push(r);
    console.log(`done (${r.latencyMs}ms)`);
  }

  // ── Per-case detail ───────────────────────────────────────────────
  for (const r of results) {
    console.log(`\n${"═".repeat(72)}`);
    console.log(`Case ${r.id}: ${r.label}`);
    console.log(`  Question : "${r.question}"`);
    console.log(`  Expanded : "${r.expanded}"`);
    console.log(`  Confidence       : ${r.confidence}  →  Gate: ${r.gateLabel}`);
    console.log(`  Top section      : ${r.topSection}  |  top doc: ...${r.topId.slice(-38)}`);
    console.log(`  Target sec rank  : ${r.tgtRank ?? "not in top-5"}`);
    console.log(`  Verified sources : ${r.verifiedCount} / ${r.top5.length}`);
    console.log(`  Retrieval counts : sem=${r.semanticCandidates} kw=${r.keywordCandidates} fused=${r.fusedCandidates} afterFilter=${r.afterRelevanceFilter}`);
    console.log(`  Shortcut         : ${r.shortcutApplied}  |  Cap: ${r.confidenceCap ?? "none"}`);
    console.log(`  Signals          : sem=${fmt(r.signals.semantic)} agr=${fmt(r.signals.agreement)} sep=${fmt(r.signals.separation)} exp=${fmt(r.signals.explicit)} coh=${fmt(r.signals.coherence)} cov=${fmt(r.signals.coverage)}`);
    console.log(`  Latency          : ${r.latencyMs}ms  (retrieval only, no generation)`);
    console.log(`\n  Top-5 results:`);
    r.top5.forEach(d =>
      console.log(`    ${d.rank}. sec=${d.section.padEnd(5)} sem=${d.semScore} kw=${d.kwScore} ${d.verified ? "✓verified" : "✗unverified"}  ...${d.id}`)
    );
    console.log(`\n  Assertions:`);
    r.assertions.forEach(a =>
      console.log(`    ${a.ok ? "✓" : "✗"}  ${a.desc}`)
    );
  }

  // ── Summary table ─────────────────────────────────────────────────
  console.log(`\n${"═".repeat(72)}`);
  console.log("AUDIT SUMMARY TABLE");
  console.log(`${"═".repeat(72)}`);
  console.log(
    `${"Case".padEnd(6)} ${"Conf".padEnd(7)} ${"Gate".padEnd(14)} ${"TopSec".padEnd(8)} ${"TgtRank".padEnd(9)} ${"Verified".padEnd(10)} ${"Assertions"}`
  );
  console.log("─".repeat(80));
  let totalPass = 0, totalFail = 0;
  for (const r of results) {
    const assOk = r.assertions.filter(a => a.ok).length;
    const assTotal = r.assertions.length;
    totalPass += assOk;
    totalFail += (assTotal - assOk);
    console.log(
      `${r.id.padEnd(6)} ${r.confidence.padEnd(7)} ${r.gateLabel.padEnd(14)} ${r.topSection.padEnd(8)} ${String(r.tgtRank ?? "—").padEnd(9)} ${String(r.verifiedCount).padEnd(10)} ${assOk}/${assTotal} pass`
    );
  }
  console.log(`\nTotal assertions: ${totalPass} passed, ${totalFail} failed`);

  const failedCases = results.flatMap(r => r.assertions.filter(a => !a.ok).map(a => `Case ${r.id}: ${a.desc}`));
  if (failedCases.length > 0) {
    console.log("\nFailed assertions:");
    failedCases.forEach(f => console.log("  ✗  " + f));
    process.exit(1);
  } else {
    console.log("\n✓  All assertions passed.");
    process.exit(0);
  }
}

main().catch(err => { console.error(err); process.exit(1); });
