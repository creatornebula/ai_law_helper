"use strict";

function classifyLegalQuery(question) {
  const q = String(question || "")
    .toLowerCase()
    .trim();

  if (!q) {
    return {
      type: "general",
      semanticWeight: 0.7,
      keywordWeight: 0.3,
    };
  }
  const hasSectionNumber =
    /\b(?:section|sec\.?)\s*\d+(?:\s*\(\s*\d+\s*\))?/i.test(q);

  const crossReference =
    /\b(refer to|references?|cross-reference|cross reference|cites?|cited by)\b/i.test(
      q,
    );

  if (hasSectionNumber && crossReference) {
    return {
      type: "cross_reference",
      semanticWeight: 0.55,
      keywordWeight: 0.45,
    };
  }

  const penalty =
    /\b(punishment|punishable|penalty|imprisonment|fine|sentence|community service|rigorous imprisonment)\b/i.test(
      q,
    );

  const definition =
    /\b(what is|meaning|define|definition|what does .* mean)\b/i.test(q);

  const exception =
    /\b(exception|exceptions|proviso|provided that|exemption|exempt)\b/i.test(
      q,
    );

  if (penalty) {
    return {
      type: "penalty",
      semanticWeight: 0.55,
      keywordWeight: 0.45,
    };
  }

  if (exception) {
    return {
      type: "exception",
      semanticWeight: 0.55,
      keywordWeight: 0.45,
    };
  }

  if (hasSectionNumber) {
    return {
      type: "section_lookup",
      semanticWeight: 0.35,
      keywordWeight: 0.65,
    };
  }

  if (definition) {
    return {
      type: "definition",
      semanticWeight: 0.65,
      keywordWeight: 0.35,
    };
  }

  return {
    type: "general",
    semanticWeight: 0.7,
    keywordWeight: 0.3,
  };
}

function extractSectionReference(question) {
  const match = String(question || "").match(
    /\b(?:section|sec\.?)\s*(\d+)(?:\s*\(\s*(\d+)\s*\))?/i,
  );

  if (!match) {
    return null;
  }

  return {
    sectionNumber: match[1],
    subsectionNumber: match[2] || null,
  };
}

module.exports = {
  classifyLegalQuery,
  extractSectionReference,
};
