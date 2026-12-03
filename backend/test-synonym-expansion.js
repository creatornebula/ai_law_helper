"use strict";

/**
 * Automated tests for the legal synonym expansion feature.
 *
 * Run with:
 *   node backend/test-synonym-expansion.js
 *
 * Follows the project's existing standalone-script test convention
 * (see test-bm25.js, test-citation-validator.js).
 *
 * Exit 0 = all tests passed.
 * Exit 1 = one or more tests failed.
 */

const { getSynonyms, getSynonymMap, __entryCount } = require("./src/preprocessing/legalSynonyms");
const {
  expandQuery,
  __internal: { MAX_EXTRA_TERMS, existingTokens, phraseRegex },
} = require("./src/preprocessing/queryExpander");
const { initializeBM25, searchBM25 } = require("./src/rag/bm25Service");

/* ─────────────────────────────────────────────────────────────────────────
   Micro test harness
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
   Section 1: legalSynonyms — dictionary integrity
   ───────────────────────────────────────────────────────────────────────── */
section("1. legalSynonyms — dictionary integrity");

assert(__entryCount > 0, "Dictionary has at least one entry");
assert(getSynonymMap() instanceof Map, "getSynonymMap() returns a Map");
assert(getSynonymMap().size === __entryCount, "Map size equals entry count");

/* ─────────────────────────────────────────────────────────────────────────
   Section 2: getSynonyms — lookup correctness
   ───────────────────────────────────────────────────────────────────────── */
section("2. getSynonyms — lookup correctness");

{
  const s = getSynonyms("stealing");
  assert(Array.isArray(s), "getSynonyms('stealing') returns an array");
  assert(s.length > 0, "getSynonyms('stealing') is non-empty");
  assert(s.includes("theft"), "getSynonyms('stealing') includes 'theft'");
}

{
  const s = getSynonyms("threatening");
  assert(s.includes("criminal intimidation"), "getSynonyms('threatening') includes 'criminal intimidation'");
}

{
  const s = getSynonyms("tricking someone to get money");
  // 'tricking' is in dictionary but 'tricking someone to get money' is not
  assert(Array.isArray(s), "getSynonyms with unknown full phrase returns array");
  assert(s.length === 0, "getSynonyms with unknown phrase returns empty array");
}

{
  const s = getSynonyms("beating");
  assert(s.includes("hurt") || s.includes("causing hurt"),
    "getSynonyms('beating') includes hurt-related term");
}

{
  const s = getSynonyms("fraud");
  assert(s.includes("cheating"), "getSynonyms('fraud') includes 'cheating'");
}

/* ─────────────────────────────────────────────────────────────────────────
   Section 3: getSynonyms — case-insensitive lookup
   ───────────────────────────────────────────────────────────────────────── */
section("3. getSynonyms — case-insensitive matching");

assert(
  JSON.stringify(getSynonyms("STEALING")) === JSON.stringify(getSynonyms("stealing")),
  "UPPERCASE trigger matches same as lowercase",
);
assert(
  JSON.stringify(getSynonyms("Stealing")) === JSON.stringify(getSynonyms("stealing")),
  "Title-case trigger matches same as lowercase",
);
assert(
  JSON.stringify(getSynonyms("  stealing  ")) === JSON.stringify(getSynonyms("stealing")),
  "Padded-whitespace trigger matches same as trimmed",
);

/* ─────────────────────────────────────────────────────────────────────────
   Section 4: getSynonyms — unknown words and empty input
   ───────────────────────────────────────────────────────────────────────── */
section("4. getSynonyms — unknown words and empty input");

assert(getSynonyms("xyzunknownword123").length === 0,
  "Unknown word returns empty array");
assert(getSynonyms("").length === 0,
  "Empty string returns empty array");
assert(getSynonyms(null).length === 0,
  "null returns empty array without throwing");
assert(getSynonyms(undefined).length === 0,
  "undefined returns empty array without throwing");
assert(getSynonyms(42).length === 0,
  "Non-string input returns empty array without throwing");

/* ─────────────────────────────────────────────────────────────────────────
   Section 5: phraseRegex — word-boundary matching
   ───────────────────────────────────────────────────────────────────────── */
section("5. phraseRegex — whole-word / whole-phrase boundary matching");

{
  const re = phraseRegex("theft");
  assert(re.test("theft"), "Matches isolated word 'theft'");
  assert(re.test("committed theft yesterday"), "Matches 'theft' in sentence");
  assert(!re.test("theftsome"), "Does NOT match 'theft' as substring of 'theftsome'");
  assert(!re.test("antitheft"), "Does NOT match 'theft' inside 'antitheft'");
}

{
  const re = phraseRegex("causing hurt");
  assert(re.test("accused of causing hurt to the victim"),
    "Matches multi-word phrase 'causing hurt'");
  assert(re.test("causing hurt"), "Matches exact multi-word phrase");
}

{
  const re = phraseRegex("grievous bodily harm");
  assert(re.test("he suffered grievous bodily harm"),
    "Matches three-word phrase in sentence");
}

/* ─────────────────────────────────────────────────────────────────────────
   Section 6: expandQuery — basic expansion
   ───────────────────────────────────────────────────────────────────────── */
section("6. expandQuery — basic expansion");

{
  const q = "What happens when someone is caught stealing?";
  const expanded = expandQuery(q);
  assert(expanded.startsWith(q), "Expanded query starts with original question (preserved verbatim)");
  assert(expanded.includes("theft"), "Expanded query includes 'theft' synonym for 'stealing'");
  assert(expanded !== q, "Expanded query is different from original (expansion occurred)");
}

{
  const q = "What is the punishment for threatening someone?";
  const expanded = expandQuery(q);
  assert(expanded.startsWith(q), "Original question preserved");
  assert(
    expanded.includes("criminal intimidation") || expanded.includes("threat"),
    "Synonym for 'threatening' is present",
  );
}

{
  const q = "What happens if someone is beaten badly?";
  const expanded = expandQuery(q);
  assert(expanded.startsWith(q), "Original question preserved for beating scenario");
  assert(
    expanded.includes("hurt") || expanded.includes("causing hurt"),
    "Expansion includes hurt-related term for 'beaten'",
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   Section 7: expandQuery — case-insensitive matching
   ───────────────────────────────────────────────────────────────────────── */
section("7. expandQuery — case-insensitive matching in full query");

{
  const qLower = "the accused was stealing from the shop";
  const qUpper = "the accused was STEALING from the shop";
  const exLower = expandQuery(qLower);
  const exUpper = expandQuery(qUpper);
  assert(exLower.includes("theft"), "Lowercase 'stealing' triggers expansion");
  assert(exUpper.includes("theft"), "Uppercase 'STEALING' triggers expansion");
}

/* ─────────────────────────────────────────────────────────────────────────
   Section 8: expandQuery — duplicate prevention
   ───────────────────────────────────────────────────────────────────────── */
section("8. expandQuery — duplicate expansion prevention");

{
  // Query already contains 'theft' — should not be added again
  const q = "What is the punishment for theft under BNS?";
  const expanded = expandQuery(q);
  // Count occurrences of 'theft' — should still be just 1 (the original)
  const count = (expanded.match(/\btheft\b/gi) || []).length;
  assert(count === 1, "Term already in query is not duplicated in expansion");
}

{
  // Query contains 'murder' — expanding 'killed' should not re-add 'murder'
  const q = "He killed a person and was charged with murder";
  const expanded = expandQuery(q);
  const murderCount = (expanded.match(/\bmurder\b/gi) || []).length;
  assert(murderCount === 1, "Synonym already present in query is not duplicated");
}

/* ─────────────────────────────────────────────────────────────────────────
   Section 9: expandQuery — MAX_EXTRA_TERMS cap
   ───────────────────────────────────────────────────────────────────────── */
section("9. expandQuery — MAX_EXTRA_TERMS cap enforced");

{
  // A query with many trigger words to push synonym count past the cap.
  // MAX_EXTRA_TERMS limits the number of synonym *items* appended —
  // each item may be a multi-word phrase ("criminal intimidation" = 1 item, 2 words).
  const q = "stealing beating threatening fraud kidnapped";
  const expanded = expandQuery(q);

  // Verify the appended *word* count is bounded by MAX_EXTRA_TERMS * 3
  // (the longest synonym phrase in the dictionary is 3 words), which is
  // a reliable upper bound that accounts for multi-word phrases.
  const extra = expanded.slice(q.length).trim();
  const extraWords = extra ? extra.split(/\s+/) : [];
  assert(
    extraWords.length <= MAX_EXTRA_TERMS * 3,
    `Appended words (${extraWords.length}) are within MAX_EXTRA_TERMS * 3 bound (${MAX_EXTRA_TERMS * 3})`,
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   Section 10: expandQuery — no recursive expansion
   ───────────────────────────────────────────────────────────────────────── */
section("10. expandQuery — no recursive expansion");

{
  // 'theft' is a synonym of 'stealing'. Expanding 'theft' itself should
  // not trigger another expansion of 'theft' → more synonyms.
  const q = "What is theft?";
  const expanded = expandQuery(q);
  // 'theft' was already in the question, so no expansion should add it again
  // and the expansion of the question itself should be stable (idempotent).
  const doubleExpanded = expandQuery(expanded);
  assert(
    doubleExpanded === expanded,
    "Calling expandQuery twice on the same result is idempotent (no recursive growth)",
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   Section 11: expandQuery — phrase matching vs substring
   ───────────────────────────────────────────────────────────────────────── */
section("11. expandQuery — whole-phrase matching, no substring accidents");

{
  // 'hit' is a trigger word. A query containing 'within' must NOT match.
  const q = "Does the law apply within the territory?";
  const expanded = expandQuery(q);
  // 'within' contains 'with' + 'in' but not a standalone 'hit'
  // Make sure we did not accidentally add hit synonyms
  assert(
    !expanded.includes("causing hurt") || q.includes("causing hurt"),
    "Word 'within' does not trigger 'hit' expansion",
  );
}

{
  // 'beat' is a trigger. 'beaten' and 'beating' are separate triggers.
  // Query with 'heartbeat' should NOT trigger 'beat' expansion.
  const q = "The victim had an irregular heartbeat";
  const expanded = expandQuery(q);
  const addedTerms = expanded.slice(q.length).trim();
  // Should have no expansion triggered by the 'beat' inside 'heartbeat'
  const heartbeatTriggered = addedTerms.length > 0 &&
    (addedTerms.includes("hurt") || addedTerms.includes("causing hurt"));
  // Note: 'heartbeat' contains 'beat' as a suffix — boundary regex should NOT match
  assert(!heartbeatTriggered, "'beat' inside 'heartbeat' does NOT trigger expansion");
}

/* ─────────────────────────────────────────────────────────────────────────
   Section 12: expandQuery — empty and edge-case inputs
   ───────────────────────────────────────────────────────────────────────── */
section("12. expandQuery — empty and edge-case inputs");

assert(expandQuery("") === "", "Empty string returns empty string");
assert(expandQuery("   ") === "", "Whitespace-only returns trimmed empty string");
assert(expandQuery(null) === null, "null returns null without throwing");
assert(expandQuery(undefined) === undefined, "undefined returns undefined without throwing");

{
  const q = "What is Section 303 of BNS?";
  const expanded = expandQuery(q);
  assert(expanded.startsWith(q), "Section lookup query preserved correctly");
}

{
  const q = "xyzcompletely unknown question with no synonyms";
  const expanded = expandQuery(q);
  assert(expanded === q.trim(), "Query with no matching triggers returns original unchanged");
}

/* ─────────────────────────────────────────────────────────────────────────
   Section 13: BM25 integration — expanded query improves keyword hits
   ───────────────────────────────────────────────────────────────────────── */
section("13. BM25 integration — synonym expansion improves keyword retrieval");

{
  const docs = [
    {
      documentId: "bns-2023-section-303-1",
      actName: "The Bharatiya Nyaya Sanhita, 2023",
      sectionNumber: "303",
      title: "Theft",
      text: "Whoever, intending to take dishonestly any moveable property out of the possession of any person without that person's consent, moves that property, is said to commit theft.",
    },
    {
      documentId: "bns-2023-section-115-1",
      actName: "The Bharatiya Nyaya Sanhita, 2023",
      sectionNumber: "115",
      title: "Voluntarily causing hurt",
      text: "Whoever does any act with the intention of thereby causing hurt to any person, or with the knowledge that he is likely thereby to cause hurt to any person, and does thereby cause hurt to any person, is said voluntarily to cause hurt.",
    },
    {
      documentId: "bns-2023-section-111-1",
      actName: "The Bharatiya Nyaya Sanhita, 2023",
      sectionNumber: "111",
      title: "Organized crime",
      text: "Any continuing unlawful activity including kidnapping, robbery, vehicle theft, extortion, land grabbing, contract killing, economic offences.",
    },
    {
      documentId: "bns-2023-section-308-1",
      actName: "The Bharatiya Nyaya Sanhita, 2023",
      sectionNumber: "308",
      title: "Extortion",
      text: "Whoever intentionally puts any person in fear of any injury to that person or to any other, and thereby dishonestly induces the person so put in fear to deliver to any person any property or valuable security, commits extortion.",
    },
    {
      documentId: "bns-2023-section-316-1",
      actName: "The Bharatiya Nyaya Sanhita, 2023",
      sectionNumber: "316",
      title: "Criminal breach of trust",
      text: "Whoever, being in any manner entrusted with property, or with any dominion over property, dishonestly misappropriates or converts to his own use that property commits criminal breach of trust.",
    },
  ];

  initializeBM25(docs);

  // Test A: "stealing" → should surface the Theft section via expanded query
  const rawQ = "What happens when someone is caught stealing?";
  const expandedQ = expandQuery(rawQ);

  const rawResults    = searchBM25(rawQ, 5);
  const expandedResults = searchBM25(expandedQ, 5);

  const rawTheftRank     = rawResults.findIndex(r => r.documentId === "bns-2023-section-303-1");
  const expandedTheftRank = expandedResults.findIndex(r => r.documentId === "bns-2023-section-303-1");

  assert(
    expandedTheftRank !== -1,
    "Expanded query surfaces the Theft section (bns-2023-section-303-1)",
  );

  const improved = rawTheftRank === -1 || expandedTheftRank <= rawTheftRank;
  assert(
    improved,
    `Theft section rank with expansion (${expandedTheftRank}) is same or better than raw (${rawTheftRank})`,
  );

  console.log(`     Raw results    : ${rawResults.map(r => r.documentId).join(", ") || "(none)"}`);
  console.log(`     Expanded query : "${expandedQ}"`);
  console.log(`     Expanded results: ${expandedResults.map(r => r.documentId).join(", ") || "(none)"}`);

  // Test B: "threatening" → should surface extortion / criminal intimidation
  const rawQ2 = "What is the law for threatening someone?";
  const expandedQ2 = expandQuery(rawQ2);
  const expandedResults2 = searchBM25(expandedQ2, 5);

  assert(
    expandedResults2.length > 0,
    "BM25 returns results for expanded 'threatening' query",
  );
  console.log(`     Expanded 'threatening' query: "${expandedQ2}"`);
  console.log(`     Results: ${expandedResults2.map(r => r.documentId).join(", ") || "(none)"}`);
}

/* ─────────────────────────────────────────────────────────────────────────
   Section 14: regression — original API surface unchanged
   ───────────────────────────────────────────────────────────────────────── */
section("14. Regression — original module exports unchanged");

{
  const hybridSvc = require("./src/rag/hybridRetrievalService");
  assert(typeof hybridSvc.hybridSearchWithConfidence === "function",
    "hybridSearchWithConfidence still exported");
  assert(typeof hybridSvc.hybridSearch === "function",
    "hybridSearch still exported");
  assert(typeof hybridSvc.initializeKeywordSearch === "function",
    "initializeKeywordSearch still exported");
  assert(typeof hybridSvc.__internal === "object",
    "__internal test helpers still exported");
}

{
  const synMod = require("./src/preprocessing/legalSynonyms");
  assert(typeof synMod.getSynonyms === "function", "getSynonyms exported");
  assert(typeof synMod.getSynonymMap === "function", "getSynonymMap exported");
}

{
  const expMod = require("./src/preprocessing/queryExpander");
  assert(typeof expMod.expandQuery === "function", "expandQuery exported");
  assert(typeof expMod.__internal === "object", "__internal helpers exported");
}

/* ─────────────────────────────────────────────────────────────────────────
   Results summary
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
