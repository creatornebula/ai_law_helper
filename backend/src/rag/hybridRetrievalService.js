"use strict";

const {
  classifyLegalQuery,
  extractSectionReference,
} = require("./queryClassifier");

const { retrieveLegalDocuments } = require("./retrievalService");

const { initializeBM25, searchBM25 } = require("./bm25Service");

const {
  getSectionDocument,
  getDocument,
  getAllDocuments,
  getDocumentCount,
} = require("./legalDocumentRepository");

const {
  expandDocumentReferences,
} = require("./crossReferenceExpansionService");

const { expandQuery } = require("../preprocessing/queryExpander");

let bm25Initialized = false;

/* ------------------------------------------------------------------ */
/* Configuration                                                       */
/* ------------------------------------------------------------------ */

const RRF_K = 60;

// PLACEHOLDERS: calibrate with a labelled evaluation set before trusting them.
const HIGH_CONFIDENCE = 0.6;

const RELEVANCE = {
  semHigh: 0.55, // semantic alone is enough above this
  semLow: 0.35, // semantic needs keyword support above this
  kwHigh: 8, // raw BM25 alone is enough above this (depends on your index)
  kwLow: 2, // minimum raw BM25 when semantic is only moderate
};

// Explicit "Section N" reference handling.
const EXPLICIT_BOOST = {
  lookup: 0.25, // "What is Section 303?"  -> near-deterministic
  concept: 0.1, // "What happens to X under Section 303?" -> only a hint
};
const SECTION_AFFINITY_BOOST = 0.08; // same section as the reference, concept queries
const COVERAGE_BOOST = 0.1; // max boost for covering the query's key terms
const LOOKUP_CONFIDENCE = 0.95;

// Retriever weights for concept questions that cite a section.
const CONCEPT_WEIGHTS = { semanticWeight: 0.55, keywordWeight: 0.45 };

// Confidence signal weights (sum to 1).
const CONFIDENCE_WEIGHTS = {
  semantic: 0.33,
  agreement: 0.22,
  separation: 0.13,
  explicit: 0.12,
  coherence: 0.08,
  coverage: 0.12,
};

// Hard ceilings: evidence of a probable mismatch must keep confidence
// below HIGH_CONFIDENCE, however good the other signals look.
const CAPS = {
  outsideReferencedSection: HIGH_CONFIDENCE - 0.05,
  lowConceptCoverage: HIGH_CONFIDENCE - 0.1,
};
const LOW_COVERAGE = 0.25;

const SUPPORT_ROLES = new Set(["proviso", "exception", "explanation"]);
const SUBSECTION_QUERIES = new Set([
  "penalty",
  "section_lookup",
  "section_concept",
  "exception",
]);
const MAX_PARENT_CHILD = 5;

// Matches ids like "bns-2023-section-303-subsection-2". Adjust if yours differ.
const CHILD_RE =
  /^(.*)-(subsection|explanation|illustration|proviso|exception)-\d+$/;

/* Boosts per query type and provision role. Data, not branching logic. */
const ROLE_BOOSTS = {
  definition: {
    section: 0.15,
    subsection: 0.15,
    illustration: -0.2,
    explanation: -0.05,
  },
  penalty: { subsection: 0.15 },
  section_lookup: { section: 0.15, illustration: -0.1, explanation: -0.05 },
  // A concept question needs the passage that explains the concept, so
  // explanations, provisos and exceptions are NOT penalised here.
  section_concept: {
    section: 0.05,
    subsection: 0.08,
    explanation: 0.05,
    proviso: 0.05,
    exception: 0.05,
    illustration: -0.05,
  },
  exception: { section: 0.05, subsection: 0.05, explanation: -0.05 },
};
const DEFAULT_ROLE_BOOSTS = { illustration: -0.1, explanation: -0.05 };

/* ------------------------------------------------------------------ */
/* Text helpers                                                        */
/* ------------------------------------------------------------------ */

// Words that carry no legal concept. Also covers "lookup" filler such as
// "what is / tell me about", so a pure lookup reduces to zero terms.
const STOPWORDS = new Set(
  (
    "bharatiya sanhita" +
    "a an and are as at be been being by can could did do does for from had " +
    "has have how i in into is it its me my of on or our shall should so " +
    "that the their them there these they this those to under was we were " +
    "what when where which who whom whose why will with would you your " +
    "say says said tell explain explains about happen happens happened " +
    "section sections subsection clause provision provisions bns act law " +
    "legal meaning mean means define defined definition describe please " +
    "show give state stated"
  ).split(" "),
);

/* Crude stemmer: prefix of 5 chars for longer words, so "attached" and
   "attachment" both become "attac". Good enough for overlap checks. */
function stem(token) {
  return token.length > 5 ? token.slice(0, 5) : token;
}

function contentTerms(text) {
  const terms = String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t && !STOPWORDS.has(t) && !/^\d+$/.test(t))
    .map(stem);

  return Array.from(new Set(terms));
}

function documentText(document) {
  if (!document) return "";

  return [document.title, document.text, document.content, document.body]
    .filter(Boolean)
    .join(" ");
}

/* Fraction of the query's key terms found in the candidate (0..1).
   null when it cannot be measured (no query terms, or no text on the doc). */
function conceptCoverage(queryTerms, document) {
  if (!queryTerms.length) return null;

  const text = documentText(document);
  if (!text) return null;

  const docTerms = new Set(contentTerms(text));
  const hits = queryTerms.filter((term) => docTerms.has(term)).length;

  return hits / queryTerms.length;
}

/* "What is Section 303?" is a pure lookup. "What happens to property attached
   to the earth under Section 303?" still has concept terms, so it is not. */
function isPureSectionLookup(question) {
  return contentTerms(question).length === 0;
}

/* ------------------------------------------------------------------ */
/* Index and scoring helpers                                           */
/* ------------------------------------------------------------------ */

function initializeKeywordSearch(documents) {
  initializeBM25(documents);
  bm25Initialized = true;
}

/* Keeps the raw score and adds normalizedScore. Raw is never overwritten. */
function normalizeScores(results) {
  if (!results.length) {
    return [];
  }

  const maxScore = results.reduce((max, r) => Math.max(max, r.score), 0);

  return results.map((result) => ({
    ...result,
    normalizedScore: maxScore > 0 ? result.score / maxScore : 0,
  }));
}

function getProvisionRole(documentId) {
  const id = String(documentId || "");

  if (/-illustration-\d+$/.test(id)) return "illustration";
  if (/-explanation-\d+$/.test(id)) return "explanation";
  if (/-proviso-\d+$/.test(id)) return "proviso";
  if (/-exception-\d+$/.test(id)) return "exception";
  if (/-subsection-\d+$/.test(id)) return "subsection";
  if (/-section-\d+$/.test(id)) return "section";

  return "other";
}

function getRoleBoost(queryType, role) {
  const table = ROLE_BOOSTS[queryType] || DEFAULT_ROLE_BOOSTS;
  return table[role] || 0;
}

/* Parent -> children index, built from the repository's public API.
   Rebuilt automatically when the document count changes. */
let childIndex = null;
let childIndexSize = -1;

function parentIdOf(documentId) {
  const match = CHILD_RE.exec(String(documentId || ""));
  return match ? match[1] : null;
}

function getChildDocuments(parentId) {
  if (!childIndex || childIndexSize !== getDocumentCount()) {
    childIndex = new Map();
    childIndexSize = getDocumentCount();

    for (const document of getAllDocuments()) {
      const parent = parentIdOf(document.documentId);
      if (!parent) continue;

      if (!childIndex.has(parent)) childIndex.set(parent, []);
      childIndex.get(parent).push(document);
    }
  }

  return childIndex.get(parentId) || [];
}

/* Context documents carry no retrieval evidence, so every score is zero. */
function asContextDocument(document, retrievalSource, expandedFrom) {
  return {
    ...document,
    score: null,
    rawSemanticScore: 0,
    rawKeywordScore: 0,
    semanticScore: 0,
    keywordScore: 0,
    hybridScore: 0,
    retrievalSource,
    expandedFrom,
  };
}

function expandResults(results) {
  const expanded = [];
  const existingIds = new Set(results.map((result) => result.documentId));

  for (const result of results) {
    expanded.push({
      ...result,
      retrievalSource: "hybrid",
      expandedFrom: null,
    });

    for (const reference of expandDocumentReferences(result.documentId)) {
      if (existingIds.has(reference.documentId)) continue;

      existingIds.add(reference.documentId);
      expanded.push(
        asContextDocument(reference, "cross_reference", result.documentId),
      );
    }
  }

  return expanded;
}

/* A selected subsection pulls in its parent section (the context container).
   A selected section pulls in its subsections for query types where they matter.
   Provisos, exceptions and explanations always travel with their section, since
   a proviso can change the outcome. Illustrations are never pulled in.
   Capped by MAX_PARENT_CHILD, and results are visited in rank order so the best
   evidence's context is added first. */
function expandParentChild(ranked, queryType, alreadyPresent) {
  const seen = new Set(alreadyPresent.map((result) => result.documentId));
  const added = [];

  const add = (document, from) => {
    if (!document || added.length >= MAX_PARENT_CHILD) return;
    if (seen.has(document.documentId)) return;

    seen.add(document.documentId);
    added.push(asContextDocument(document, "parent_child", from));
  };

  for (const result of ranked) {
    const parentId = parentIdOf(result.documentId);
    const sectionId = parentId || result.documentId;

    if (parentId) add(getDocument(parentId), result.documentId);

    for (const child of getChildDocuments(sectionId)) {
      const role = getProvisionRole(child.documentId);
      const wantSubsection =
        !parentId && role === "subsection" && SUBSECTION_QUERIES.has(queryType);

      if (SUPPORT_ROLES.has(role) || wantSubsection) {
        add(child, result.documentId);
      }
    }
  }

  return added;
}

/* ------------------------------------------------------------------ */
/* Explicit section references                                         */
/* ------------------------------------------------------------------ */

const NO_TARGET = Object.freeze({
  found: false,
  documentId: null,
  sectionNumber: null,
});

/* Injects (or flags) the document the question explicitly names.
   Returns the target so later stages can check the *final top result*
   against it, instead of a global "a match exists somewhere" flag. */
function addExplicitSectionReference(reference, combined) {
  if (!reference) return NO_TARGET;

  let targetDocument = null;

  if (reference.subsectionNumber) {
    const parentDocument = getSectionDocument(reference.sectionNumber);
    if (!parentDocument) return NO_TARGET;

    targetDocument = getDocument(
      `${parentDocument.documentId}-subsection-${reference.subsectionNumber}`,
    );
  } else {
    targetDocument = getSectionDocument(reference.sectionNumber);
  }

  if (!targetDocument) return NO_TARGET;

  const target = {
    found: true,
    documentId: targetDocument.documentId,
    sectionNumber: String(reference.sectionNumber),
  };

  const existing = combined.get(targetDocument.documentId);

  if (existing) {
    existing.explicitSectionMatch = true;
    return target;
  }

  combined.set(targetDocument.documentId, {
    documentId: targetDocument.documentId,
    rawSemanticScore: 0,
    semanticScore: 0,
    semanticRank: null,
    rawKeywordScore: 0,
    keywordScore: 0,
    keywordRank: null,
    explicitSectionMatch: true,
    result: targetDocument,
  });

  return target;
}

/* Stricter than "keyword > 0 OR semantic > x": moderate semantic similarity
   needs lexical support, and a stray word overlap alone is not enough. */
function isRelevant(item) {
  const sem = item.rawSemanticScore;
  const kw = item.rawKeywordScore;

  return (
    item.explicitSectionMatch ||
    sem >= RELEVANCE.semHigh ||
    kw >= RELEVANCE.kwHigh ||
    (sem >= RELEVANCE.semLow && kw >= RELEVANCE.kwLow)
  );
}

function sectionOf(item) {
  return item.result && item.result.sectionNumber != null
    ? String(item.result.sectionNumber)
    : null;
}

/* 1 at rank 1, falling linearly to ~0 at the end of the pool, 0 if absent. */
function rankStrength(rank, candidateLimit) {
  return rank ? 1 - (rank - 1) / candidateLimit : 0;
}

/* ------------------------------------------------------------------ */
/* Confidence                                                          */
/* ------------------------------------------------------------------ */

/* Multi-signal confidence in 0..1.

   ctx = {
     queryProfile,   // effective profile (type may be "section_concept")
     candidateLimit,
     mode,           // "lookup" | "concept" | "none"
     target,         // explicit section target ({ found, documentId, sectionNumber })
   }

   Confidence measures retrieval evidence only, not legal correctness.
   Returns the signals and notes so the decision can be explained. */
function scoreConfidence(ranked, ctx) {
  if (!ranked.length) {
    return { confidence: 0, signals: {}, notes: { reason: "no_results" } };
  }

  const { queryProfile, candidateLimit, mode, target = NO_TARGET } = ctx;

  const top = ranked[0];
  const second = ranked[1];
  const notes = { shortcut: false, cap: null };

  const topIsTarget = target.found && top.documentId === target.documentId;
  const topInTargetSection =
    target.found && sectionOf(top) === target.sectionNumber;

  // Raw semantic similarity of the best candidate.
  const semantic = Math.min(top.rawSemanticScore / 0.75, 1);

  // Rank agreement: BOTH retrievers must rank it high.
  let agreement = Math.min(
    rankStrength(top.semanticRank, candidateLimit),
    rankStrength(top.keywordRank, candidateLimit),
  );

  if (queryProfile.type === "definition" && top.semanticRank) {
    agreement = Math.max(
      agreement,
      rankStrength(top.semanticRank, candidateLimit),
    );
  }

  // Separation between #1 and #2.
  const separation = second
    ? Math.min(
        (top.hybridScore - second.hybridScore) /
          Math.max(top.hybridScore, 1e-9),
        1,
      )
    : 1;

  // Explicit match counts only if it is the TOP result. For concept questions
  // the section reference says where to look, not that the passage answers it.
  const explicit = top.explicitSectionMatch ? (mode === "lookup" ? 1 : 0.5) : 0;

  // Top results concentrate on one section (neutral 0.5 if sectionNumber missing).
  const sections = ranked.slice(0, 3).map(sectionOf).filter(Boolean);

  let coherence = sections.length
    ? sections.filter((s) => s === sections[0]).length / sections.length
    : 0.5;

  // Top two in the same section: a close score is coherent evidence, not ambiguity.
  if (sections.length >= 2 && sections[0] === sections[1]) {
    coherence = 1;
  }

  // Does the top passage actually contain the query's key concepts?
  // Neutral 0.5 when it cannot be measured.
  const measuredCoverage = top.coverage;
  const coverage = measuredCoverage == null ? 0.5 : measuredCoverage;

  const signals = {
    semantic,
    agreement,
    separation,
    explicit,
    coherence,
    coverage,
  };

  // "What is Section N?" where the top result IS that exact provision.
  // Never applies to concept questions, and never when the top result
  // is anything other than the requested provision.
  if (mode === "lookup" && topIsTarget) {
    notes.shortcut = true;
    return { confidence: LOOKUP_CONFIDENCE, signals, notes };
  }

  // An exact subsection reference can establish retrieval confidence
  // for a penalty question, but only when the top result is that target.
  if (
    mode === "concept" &&
    queryProfile.type === "penalty" &&
    target.found &&
    topIsTarget
  ) {
    notes.shortcut = true;
    notes.reason = "exact_subsection_penalty_match";
    return { confidence: LOOKUP_CONFIDENCE, signals, notes };
  }

  // An exact subsection reference can establish retrieval confidence
  // for a penalty question, but only when the top result is that target.
  if (
    mode === "concept" &&
    queryProfile.type === "penalty" &&
    target.found &&
    topIsTarget
  ) {
    notes.shortcut = true;
    notes.reason = "exact_subsection_penalty_match";
    return { confidence: LOOKUP_CONFIDENCE, signals, notes };
  }

  if (mode === "cross_reference" && topIsTarget) {
    notes.shortcut = true;
    return {
      confidence: Math.max(
        HIGH_CONFIDENCE,
        CONFIDENCE_WEIGHTS.explicit * explicit +
          CONFIDENCE_WEIGHTS.coherence * coherence,
      ),
      signals,
      notes,
    };
  }

  let confidence = Math.min(
    CONFIDENCE_WEIGHTS.semantic * semantic +
      CONFIDENCE_WEIGHTS.agreement * agreement +
      CONFIDENCE_WEIGHTS.separation * separation +
      CONFIDENCE_WEIGHTS.explicit * explicit +
      CONFIDENCE_WEIGHTS.coherence * coherence +
      CONFIDENCE_WEIGHTS.coverage * coverage,
    1,
  );

  // Ceilings for probable mismatches.
  if (mode !== "none" && target.found && !topInTargetSection) {
    if (confidence > CAPS.outsideReferencedSection) {
      confidence = CAPS.outsideReferencedSection;
      notes.cap = "top_outside_referenced_section";
    }
  }

  if (
    mode === "concept" &&
    measuredCoverage != null &&
    measuredCoverage < LOW_COVERAGE &&
    confidence > CAPS.lowConceptCoverage
  ) {
    confidence = CAPS.lowConceptCoverage;
    notes.cap = notes.cap || "low_concept_coverage";
  }

  return { confidence, signals, notes };
}

/* ------------------------------------------------------------------ */
/* Search                                                              */
/* ------------------------------------------------------------------ */

/* Decides how the question's section reference (if any) should be treated,
   and returns the effective query profile used for ranking and confidence. */
function buildQueryContext(question) {
  const classified = classifyLegalQuery(question);
  const reference = extractSectionReference(question);

  if (reference && classified.type === "cross_reference") {
    return {
      queryProfile: classified,
      reference,
      mode: "cross_reference",
    };
  }

  if (!reference) {
    return { queryProfile: classified, reference: null, mode: "none" };
  }

  const pure =
    classified.type === "section_lookup" && isPureSectionLookup(question);

  if (pure) {
    return { queryProfile: classified, reference, mode: "lookup" };
  }

  // A concept question that cites a section. If the classifier called it a
  // section_lookup, re-type it so exact-match rewards do not apply.
  const queryProfile =
    classified.type === "section_lookup"
      ? { ...classified, type: "section_concept", ...CONCEPT_WEIGHTS }
      : classified;

  return { queryProfile, reference, mode: "concept" };
}

async function hybridSearchWithConfidence(question, limit = 5, options = {}) {
  if (!bm25Initialized) {
    throw new Error("BM25 index has not been initialized.");
  }

  const candidateLimit = Math.max(limit * 4, 20);

  // Expand the query with legal synonyms before retrieval.
  // Both semantic (Qdrant) and keyword (BM25) retrieval use the expanded query so that
  // colloquial terms (e.g. "stealing") are bridged to statutory vocabulary (e.g. "theft").
  // The original `question` string is NOT modified here; it is passed to Ollama generation
  // unchanged by legalQuestionService.js so the user's phrasing reaches the model as-is.
  const bm25Query = expandQuery(question);

  const semanticResults = await retrieveLegalDocuments(
    bm25Query,
    candidateLimit,
  );

  const keywordResults = searchBM25(bm25Query, candidateLimit);

  const semantic = normalizeScores(
    semanticResults.map((result) => ({
      documentId: result.documentId,
      score: result.score,
      result,
    })),
  );

  const keyword = normalizeScores(
    keywordResults.map((result) => ({
      documentId: result.documentId,
      score: result.score,
      result: result.document,
    })),
  );

  const combined = new Map();

  semantic.forEach((item, index) => {
    combined.set(item.documentId, {
      documentId: item.documentId,
      rawSemanticScore: item.score,
      semanticScore: item.normalizedScore,
      semanticRank: index + 1,
      rawKeywordScore: 0,
      keywordScore: 0,
      keywordRank: null,
      result: item.result,
    });
  });

  keyword.forEach((item, index) => {
    const existing = combined.get(item.documentId);

    if (existing) {
      existing.rawKeywordScore = item.score;
      existing.keywordScore = item.normalizedScore;
      existing.keywordRank = index + 1;
    } else {
      combined.set(item.documentId, {
        documentId: item.documentId,
        rawSemanticScore: 0,
        semanticScore: 0,
        semanticRank: null,
        rawKeywordScore: item.score,
        keywordScore: item.normalizedScore,
        keywordRank: index + 1,
        result: item.result,
      });
    }
  });

  const { queryProfile, reference, mode } = buildQueryContext(question);
  const target = addExplicitSectionReference(reference, combined);
  // Use the synonym-expanded query for coverage term extraction so that
  // colloquial words ("stealing") that were expanded to statutory vocabulary
  // ("theft") can match against the document text.  Both semantic retrieval
  // and BM25 already use bm25Query above; coverage uses the same source for
  // consistency.  The original question reaches Ollama generation unchanged.
  const queryTerms = contentTerms(bm25Query);

  // RRF: rank-based, so semantic and BM25 scales never need to be comparable.
  // The query-type weights still bias which retriever counts more.
  const weightSum =
    queryProfile.semanticWeight + queryProfile.keywordWeight || 1;

  const explicitBoostValue =
    mode === "lookup" ? EXPLICIT_BOOST.lookup : EXPLICIT_BOOST.concept;

  const scored = Array.from(combined.values())
    .map((item) => {
      const role = getProvisionRole(item.documentId);

      const rrfSemantic = item.semanticRank
        ? 1 / (RRF_K + item.semanticRank)
        : 0;
      const rrfKeyword = item.keywordRank ? 1 / (RRF_K + item.keywordRank) : 0;

      const rrfScore = rrfSemantic + rrfKeyword;

      // Scale to ~0..1 so the boosts (0.05 to 0.25) keep their meaning.
      const rrfNormalized = rrfScore / (2 / (RRF_K + 1));
      const weighted =
        (rrfSemantic * queryProfile.semanticWeight +
          rrfKeyword * queryProfile.keywordWeight) /
        (weightSum / (RRF_K + 1));

      const explicitSectionMatch = item.explicitSectionMatch || false;
      const coverage = conceptCoverage(queryTerms, item.result);

      // Every adjustment is recorded so a ranking decision can be explained.
      const boosts = {
        role: getRoleBoost(queryProfile.type, role),
        explicit: explicitSectionMatch ? explicitBoostValue : 0,
        sectionAffinity:
          mode === "concept" &&
          target.found &&
          !explicitSectionMatch &&
          sectionOf(item) === target.sectionNumber
            ? SECTION_AFFINITY_BOOST
            : 0,
        coverage:
          mode === "none" || coverage == null ? 0 : COVERAGE_BOOST * coverage,
      };

      const boostTotal =
        boosts.role +
        boosts.explicit +
        boosts.sectionAffinity +
        boosts.coverage;

      return {
        ...item,
        queryType: queryProfile.type,
        provisionRole: role,
        explicitSectionMatch,
        coverage,
        boosts,
        rrfScore,
        hybridScore: weighted * 0.5 + rrfNormalized * 0.5 + boostTotal,
      };
    })
    .sort(
      (a, b) =>
        b.hybridScore - a.hybridScore ||
        (a.semanticRank ?? Infinity) - (b.semanticRank ?? Infinity),
    );

  const relevant = scored.filter(isRelevant);

  if ((mode === "lookup" || mode === "cross_reference") && target.found) {
    relevant.sort((a, b) => {
      if (a.documentId === target.documentId) return -1;
      if (b.documentId === target.documentId) return 1;

      return (
        b.hybridScore - a.hybridScore ||
        (a.semanticRank ?? Infinity) - (b.semanticRank ?? Infinity)
      );
    });
  }

  const topN = relevant.slice(0, limit);

  const top = topN[0];

  const { confidence, signals, notes } = scoreConfidence(topN, {
    queryProfile,
    candidateLimit,
    mode,
    target,
  });

  const rankedResults = topN.map((item) => ({
    ...item.result,
    rawSemanticScore: item.rawSemanticScore,
    semanticScore: item.semanticScore,
    rawKeywordScore: item.rawKeywordScore,
    keywordScore: item.keywordScore,
    rrfScore: item.rrfScore,
    hybridScore: item.hybridScore,
  }));

  const withReferences =
    options.expandReferences === false
      ? rankedResults
      : expandResults(rankedResults);

  const parentChild =
    options.expandParents === false
      ? []
      : expandParentChild(rankedResults, queryProfile.type, withReferences);

  // Expansion runs after confidence scoring: extras are context, not evidence.
  const results = [...withReferences, ...parentChild];

  return {
    results,
    confidence,
    isConfident: confidence >= HIGH_CONFIDENCE,
    diagnostics: {
      queryType: queryProfile.type,
      referenceMode: mode,
      queryTerms,
      semanticCandidates: semanticResults.length,
      keywordCandidates: keywordResults.length,
      fusedCandidates: scored.length,
      afterRelevanceFilter: relevant.length,
      rejectedByRelevance: scored.length - relevant.length,
      explicitSectionMatch: target.found,
      explicitTarget: target.documentId,
      crossReferencesExpanded: withReferences.length - rankedResults.length,
      parentChildExpanded: parentChild.length,
      topDocumentId: top ? top.documentId : null,
      topScore: top ? top.hybridScore : 0,
      topRawSemanticScore: top ? top.rawSemanticScore : 0,
      topRawKeywordScore: top ? top.rawKeywordScore : 0,
      topSemanticRank: top ? top.semanticRank : null,
      topKeywordRank: top ? top.keywordRank : null,
      topCoverage: top ? top.coverage : null,
      topBoosts: top ? top.boosts : null,
      shortcutApplied: notes.shortcut,
      confidenceCap: notes.cap,
      signals,
      confidence,
    },
  };
}

/* Backward compatible: still returns an array, with confidence and diagnostics
   attached as non-enumerable properties. */
async function hybridSearch(question, limit = 5, options = {}) {
  const { results, confidence, isConfident, diagnostics } =
    await hybridSearchWithConfidence(question, limit, options);

  Object.defineProperties(results, {
    confidence: { value: confidence },
    isConfident: { value: isConfident },
    diagnostics: { value: diagnostics },
  });

  return results;
}

module.exports = {
  initializeKeywordSearch,
  hybridSearch,
  hybridSearchWithConfidence,
  // Exposed for unit and regression tests only.
  __internal: {
    scoreConfidence,
    isPureSectionLookup,
    contentTerms,
    conceptCoverage,
    getRoleBoost,
    CONFIG: { HIGH_CONFIDENCE, CONFIDENCE_WEIGHTS, CAPS, EXPLICIT_BOOST },
  },
};
