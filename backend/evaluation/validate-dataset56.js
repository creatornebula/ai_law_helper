"use strict";

/**
 * validate-dataset56.js
 *
 * Validates legalQuestions56.json against quality and schema requirements
 * before running the evaluation. Exits with code 1 if any check fails.
 * Does NOT call hybridSearchWithConfidence or any live services.
 */

const fs = require("fs");
const path = require("path");

const DATASET_PATH = path.join(__dirname, "legalQuestions56.json");
const EXPECTED_COUNT = 56;
const VALID_EXPECTED = new Set(["answer", "fallback"]);
const VALID_CATEGORIES = new Set([
  "exact_reference",
  "statutory_language",
  "colloquial",
  "ambiguous",
  "adjacent_provision",
  "unsupported",
  "unrelated",
]);

// ── Load ─────────────────────────────────────────────────────────────────────

let dataset;
try {
  const raw = fs.readFileSync(DATASET_PATH, "utf8");
  dataset = JSON.parse(raw);
} catch (err) {
  console.error("FAIL: Could not load dataset:", err.message);
  process.exit(1);
}

let failures = 0;
let warnings = 0;
const seen = {
  ids: new Set(),
  questions: new Set(),
};

function fail(msg) {
  console.error("  FAIL:", msg);
  failures++;
}

function warn(msg) {
  console.warn("  WARN:", msg);
  warnings++;
}

function pass(msg) {
  console.log("  PASS:", msg);
}

// ── Check 1: Array ────────────────────────────────────────────────────────────
console.log("\n[1] Dataset is an array");
if (!Array.isArray(dataset)) {
  fail("Dataset root must be a JSON array");
  process.exit(1);
} else {
  pass(`Dataset is an array with ${dataset.length} entries`);
}

// ── Check 2: Count ────────────────────────────────────────────────────────────
console.log("\n[2] Entry count == 56");
if (dataset.length !== EXPECTED_COUNT) {
  fail(`Expected ${EXPECTED_COUNT} entries, found ${dataset.length}`);
} else {
  pass(`Exactly ${EXPECTED_COUNT} entries`);
}

// ── Check 3: Per-entry validation ─────────────────────────────────────────────
console.log("\n[3] Per-entry schema and quality checks");
const categoryCount = {};
const reviewFlags = [];

for (let i = 0; i < dataset.length; i++) {
  const item = dataset[i];
  const loc = `Entry[${i}] id=${item.id ?? "(missing)"}`;

  // 3a. Required fields present and non-empty
  if (!item.id || typeof item.id !== "string" || !item.id.trim()) {
    fail(`${loc}: missing or empty 'id'`);
  }
  if (!item.question || typeof item.question !== "string" || !item.question.trim()) {
    fail(`${loc}: missing or empty 'question'`);
  }
  if (!item.expected) {
    fail(`${loc}: missing 'expected'`);
  }
  if (!item.category) {
    fail(`${loc}: missing 'category'`);
  }
  if (!item.justification || typeof item.justification !== "string" || !item.justification.trim()) {
    fail(`${loc}: missing or empty 'justification'`);
  }
  if (!item.relevanceCriterion || typeof item.relevanceCriterion !== "string") {
    fail(`${loc}: missing 'relevanceCriterion'`);
  }

  // 3b. Unique ID
  if (item.id) {
    if (seen.ids.has(item.id)) {
      fail(`${loc}: duplicate id '${item.id}'`);
    } else {
      seen.ids.add(item.id);
    }
  }

  // 3c. Near-duplicate question detection (exact match only — human review for paraphrases)
  if (item.question) {
    const norm = item.question.trim().toLowerCase();
    if (seen.questions.has(norm)) {
      fail(`${loc}: duplicate question text '${item.question}'`);
    } else {
      seen.questions.add(norm);
    }
  }

  // 3d. Valid 'expected' value
  if (item.expected && !VALID_EXPECTED.has(item.expected)) {
    fail(`${loc}: invalid 'expected' value '${item.expected}' (must be 'answer' or 'fallback')`);
  }

  // 3e. Valid category
  if (item.category && !VALID_CATEGORIES.has(item.category)) {
    fail(`${loc}: unknown category '${item.category}'`);
  }
  if (item.category) {
    categoryCount[item.category] = (categoryCount[item.category] || 0) + 1;
  }

  // 3f. 'expectedSections' must be an array (may be empty for fallback queries)
  if (!Array.isArray(item.expectedSections)) {
    fail(`${loc}: 'expectedSections' must be an array`);
  } else {
    // Fallback queries should have empty expectedSections
    if (item.expected === "fallback" && item.expectedSections.length > 0) {
      warn(`${loc}: expected='fallback' but has expectedSections=${JSON.stringify(item.expectedSections)} — verify this is intentional`);
    }
    // Answer queries should have at least one section
    if (item.expected === "answer" && item.expectedSections.length === 0) {
      warn(`${loc}: expected='answer' but expectedSections is empty — no retrieval relevance criterion possible`);
    }
    // Section numbers should be strings of digits
    for (const sec of item.expectedSections) {
      if (typeof sec !== "string" || !/^\d+$/.test(sec)) {
        fail(`${loc}: expectedSections contains invalid value '${sec}' — must be a string of digits`);
      }
    }
  }

  // 3g. Collect review flags
  if (item.reviewFlag) {
    reviewFlags.push({ id: item.id, flag: item.reviewFlag });
  }
}

pass(`Unique IDs: ${seen.ids.size}`);
pass(`Unique questions: ${seen.questions.size}`);

// ── Check 4: Category distribution ───────────────────────────────────────────
console.log("\n[4] Category distribution");
for (const [cat, count] of Object.entries(categoryCount).sort()) {
  console.log(`  ${cat.padEnd(22)}: ${count}`);
}

// Sanity: at least some negatives must exist
const negatives = dataset.filter(d => d.expected === "fallback").length;
const positives = dataset.filter(d => d.expected === "answer").length;
console.log(`\n  Positive (answer)  : ${positives}`);
console.log(`  Negative (fallback): ${negatives}`);
if (negatives < 8) {
  fail(`Too few negative (fallback) cases: ${negatives}. Need at least 8 to measure FPR meaningfully.`);
} else {
  pass(`Sufficient negative cases: ${negatives}`);
}
if (positives < 20) {
  warn(`Only ${positives} positive (answer) cases — consider adding more for recall measurement`);
} else {
  pass(`Sufficient positive cases: ${positives}`);
}

// ── Check 5: Review flags ─────────────────────────────────────────────────────
console.log("\n[5] Entries flagged for manual review");
if (reviewFlags.length === 0) {
  console.log("  None");
} else {
  for (const { id, flag } of reviewFlags) {
    console.log(`  [REVIEW] ${id}: ${flag}`);
  }
}

// ── Summary ───────────────────────────────────────────────────────────────────
console.log("\n==============================");
console.log("DATASET VALIDATION SUMMARY");
console.log("==============================");
console.log(`Total entries : ${dataset.length}`);
console.log(`Failures      : ${failures}`);
console.log(`Warnings      : ${warnings}`);
console.log(`Review flags  : ${reviewFlags.length}`);

if (failures > 0) {
  console.error(`\nValidation FAILED with ${failures} error(s). Fix before running evaluation.`);
  process.exit(1);
} else {
  console.log("\nValidation PASSED. Dataset is ready for evaluation.");
  process.exit(0);
}
