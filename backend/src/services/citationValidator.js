"use strict";

function extractCitedSections(answer) {
  const text = String(answer || "");

  const matches = [
    ...text.matchAll(/\b(?:section|sec\.?)\s+(\d+)(?:\s*\(\s*(\d+)\s*\))?/gi),
  ];

  return [
    ...new Set(
      matches.map((match) => ({
        sectionNumber: match[1],
        subsectionNumber: match[2] || null,
      })),
    ),
  ];
}

function getSourceSection(source) {
  return String(source.sectionNumber || "");
}

function validateCitations(answer, sources) {
  if (typeof answer !== "string" || !answer.trim()) {
    return {
      valid: false,
      reason: "empty_answer",
      citedSections: [],
      supportedSections: [],
      unsupportedCitations: [],
    };
  }

  if (!Array.isArray(sources) || sources.length === 0) {
    return {
      valid: false,
      reason: "no_sources",
      citedSections: [],
      supportedSections: [],
      unsupportedCitations: [],
    };
  }

  const citedSections = extractCitedSections(answer);

  const supportedSections = sources
    .map((source) => {
      const documentId = String(source.documentId || "");

      const subsectionMatch = documentId.match(/-subsection-(\d+)$/);

      return {
        sectionNumber: String(source.sectionNumber || ""),
        subsectionNumber: subsectionMatch ? subsectionMatch[1] : null,
      };
    })
    .filter((source) => source.sectionNumber);

  const unsupportedCitations = citedSections.filter((citation) => {
    return !supportedSections.some((source) => {
      if (source.sectionNumber !== citation.sectionNumber) {
        return false;
      }

      // A citation to the whole section is supported
      // by any verified document belonging to that section.
      if (!citation.subsectionNumber) {
        return true;
      }

      // A subsection citation requires an exact
      // verified subsection source.
      return source.subsectionNumber === citation.subsectionNumber;
    });
  });
  const valid = citedSections.length > 0 && unsupportedCitations.length === 0;

  return {
    valid,
    reason: valid
      ? "citations_supported"
      : citedSections.length === 0
        ? "no_citation_found"
        : "unsupported_citation",
    citedSections,
    supportedSections,
    unsupportedCitations,
  };
}

function validateCitationMetadata(citations, sources) {
  if (!Array.isArray(citations) || citations.length === 0) {
    return {
      valid: false,
      reason: "no_citation_metadata",
      unsupportedCitations: [],
    };
  }

  if (!Array.isArray(sources) || sources.length === 0) {
    return {
      valid: false,
      reason: "no_sources",
      unsupportedCitations: citations,
    };
  }

  const verifiedSources = sources.filter(
    (source) => source.verificationStatus === "verified",
  );

  const unsupportedCitations = citations.filter((citation) => {
    if (
      !citation ||
      typeof citation.documentId !== "string" ||
      typeof citation.sectionNumber !== "string"
    ) {
      return true;
    }

    const match = citation.sectionNumber
      .trim()
      .match(/^(\d+)(?:\s*\(\s*(\d+)\s*\))?$/);

    if (!match) {
      return true;
    }

    const citedSection = match[1];
    const citedSubsection = match[2] || null;

    return !verifiedSources.some((source) => {
      if (source.documentId !== citation.documentId) {
        return false;
      }

      if (String(source.sectionNumber) !== citedSection) {
        return false;
      }

      const subsectionMatch = String(source.documentId).match(
        /-subsection-(\d+)$/,
      );
      const sourceSubsection = subsectionMatch ? subsectionMatch[1] : null;

      // Section-only citations must match a section-level source.
      // A section-only citation is supported by any verified
      // source belonging to that section.
      if (!citedSubsection) {
        return true;
      }

      // Subsection citations must match that exact subsection.
      return sourceSubsection === citedSubsection;
    });
  });

  return {
    valid: unsupportedCitations.length === 0,
    reason:
      unsupportedCitations.length === 0
        ? "citations_supported"
        : "unsupported_citation_metadata",
    unsupportedCitations,
  };
}
module.exports = {
  extractCitedSections,
  validateCitations,
  validateCitationMetadata,
};
