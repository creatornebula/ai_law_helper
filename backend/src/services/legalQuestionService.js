"use strict";

const {
  validateCitations,
  validateCitationMetadata,
} = require("./citationValidator");
const { hybridSearchWithConfidence } = require("../rag/hybridRetrievalService");
const { generateLegalAnswer } = require("./generationService");

const FALLBACK_ANSWER =
  "I could not find sufficiently verified legal sources to answer this question.";

function safeFallback({
  reason,
  retrieved,
  verifiedCount,
  confidence,
  diagnostics,
}) {
  return {
    answer: FALLBACK_ANSWER,
    sources: [],
    retrieval: {
      retrievedCount: retrieved.length,
      verifiedCount,
      confidence,
      fallbackReason: reason,
    },
    model: null,
    diagnostics, // internal only: strip before returning to clients
  };
}

async function askLegalQuestion(question, options = {}) {
  if (typeof question !== "string" || !question.trim()) {
    throw new Error("Legal question is required.");
  }

  const trimmed = question.trim();
  const limit = options.limit || 5;

  const {
    results: retrieved,
    confidence,
    isConfident,
    ...retrievalMeta // e.g. queryType, thresholds, whatever the retrieval layer reports
  } = await hybridSearchWithConfidence(trimmed, limit, {
    expandReferences: options.expandReferences !== false,
  });

  // Internal diagnostics for the evaluation harness. Adjust the per-candidate
  // field names to match what hybridRetrievalService actually returns.
  const diagnostics = {
    ...retrievalMeta,
    confidence,
    isConfident,
    candidates: retrieved.map((source, index) => ({
      rank: index + 1,
      id: source.id,
      verificationStatus: source.verificationStatus,
      semanticScore: source.semanticScore,
      keywordScore: source.keywordScore,
    })),
  };

  // Gate 1: only verified material is ever eligible for generation.
  const verifiedSources = retrieved.filter(
    (source) => source.verificationStatus === "verified",
  );

  if (verifiedSources.length === 0) {
    return safeFallback({
      reason: "no_verified_sources",
      retrieved,
      verifiedCount: 0,
      confidence,
      diagnostics,
    });
  }

  // Gate 2: confidence. The threshold lives in the retrieval/confidence layer,
  // not here. Pass { confidenceGate: false } to bypass while calibrating.
  if (options.confidenceGate !== false && !isConfident) {
    return safeFallback({
      reason: "low_confidence",
      retrieved,
      verifiedCount: verifiedSources.length,
      confidence,
      diagnostics,
    });
  }

  const generation = await generateLegalAnswer(trimmed, verifiedSources);

  const metadataValidation = validateCitationMetadata(
    generation.citations,
    verifiedSources,
  );

  if (!metadataValidation.valid) {
    return safeFallback({
      reason: metadataValidation.reason,
      retrieved,
      verifiedCount: verifiedSources.length,
      confidence,
      diagnostics: {
        ...diagnostics,
        metadataValidation,
      },
    });
  }

  const citationValidation = validateCitations(
    generation.answer,
    verifiedSources,
  );

  if (!citationValidation.valid) {
    return safeFallback({
      reason: citationValidation.reason,
      retrieved,
      verifiedCount: verifiedSources.length,
      confidence,
      diagnostics: {
        ...diagnostics,
        citationValidation,
      },
    });
  }

  return {
    answer: generation.answer,
    sources: verifiedSources,
    retrieval: {
      retrievedCount: retrieved.length,
      verifiedCount: verifiedSources.length,
      confidence,
      fallbackReason: null,
    },
    model: generation.model,
    diagnostics: {
      ...diagnostics,
      citationValidation,
    },
  };
}

module.exports = {
  askLegalQuestion,
};
