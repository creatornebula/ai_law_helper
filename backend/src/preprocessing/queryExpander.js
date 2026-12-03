"use strict";

/**
 * Safe legal query expansion for BM25 keyword retrieval.
 *
 * Rules enforced here:
 *  1. The original query is always preserved verbatim.
 *  2. Synonyms are appended as extra terms — never substituted.
 *  3. Matching is whole-word/whole-phrase only (no substring accidents).
 *  4. Case and whitespace are normalised for matching only; original text is untouched.
 *  5. At most MAX_EXTRA_TERMS synonym terms are added to cap BM25 noise.
 *  6. Expansion is single-pass (no recursion — expanded terms are never re-expanded).
 *  7. Duplicate terms (already present in the query) are silently skipped.
 *  8. Unknown phrases silently produce no expansion (no error thrown).
 */

const { getSynonymMap } = require("./legalSynonyms");

/** Maximum number of synonym tokens appended to the query. */
const MAX_EXTRA_TERMS = 5;

/**
 * Build a Set of lowercase tokens already present in the query.
 * Used to skip synonyms that duplicate existing content.
 *
 * @param {string} text
 * @returns {Set<string>}
 */
function existingTokens(text) {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean),
  );
}

/**
 * Create a word-boundary regex that matches a phrase (one or more words)
 * as a standalone unit anywhere in the text.
 *
 * Single-word phrases use \b anchors.
 * Multi-word phrases use a start-of-word / end-of-word guard that works
 * even when the phrase begins or ends with a word that sits at a position
 * where \b fires (e.g. at string start/end or adjacent to punctuation).
 *
 * @param {string} phrase
 * @returns {RegExp}
 */
function phraseRegex(phrase) {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // For single words and multi-word phrases the same anchor works.
  return new RegExp(`(?<![\\w])${escaped}(?![\\w])`, "i");
}

/**
 * Expand a query string with relevant legal synonyms for BM25 retrieval.
 *
 * Only the BM25 keyword search should receive the expanded query.
 * Semantic (embedding) search, answer generation, and citation validation
 * must always use the original, unchanged question.
 *
 * @param {string} question - The original user question.
 * @returns {string} The original question followed by appended synonym terms,
 *                   or the original question unchanged if no matches are found.
 */
function expandQuery(question) {
  if (!question || typeof question !== "string") return question;

  const trimmed = question.trim();
  if (!trimmed) return trimmed; // whitespace-only → return ""

  const synMap = getSynonymMap();
  const existing = existingTokens(trimmed);
  const added = [];

  // Sort entries longest-first so "grievous bodily harm" is tested before
  // "bodily harm" and before "harm" (if it existed), preventing double-matches
  // when a longer phrase wholly contains a shorter trigger.
  const entries = [...synMap.entries()].sort(
    (a, b) => b[0].length - a[0].length,
  );

  for (const [trigger, synonyms] of entries) {
    if (added.length >= MAX_EXTRA_TERMS) break;

    if (!phraseRegex(trigger).test(trimmed)) continue;

    for (const syn of synonyms) {
      // Re-check cap after every individual synonym push, not just per-trigger.
      if (added.length >= MAX_EXTRA_TERMS) break;

      const synNorm = syn.toLowerCase();

      // Skip if this synonym (or all its tokens) is already in the query.
      const synTokens = synNorm.split(/\s+/).filter(Boolean);
      const alreadyPresent =
        synTokens.every((t) => existing.has(t)) ||
        phraseRegex(syn).test(trimmed);

      if (alreadyPresent) continue;

      added.push(syn);
      // Mark each token of the newly added synonym as "present" so a later
      // iteration does not add it again from a different trigger.
      synTokens.forEach((t) => existing.add(t));
    }
  }

  if (added.length === 0) return trimmed;

  return `${trimmed} ${added.join(" ")}`;
}

module.exports = {
  expandQuery,
  // Exposed for tests only.
  __internal: {
    MAX_EXTRA_TERMS,
    existingTokens,
    phraseRegex,
  },
};
