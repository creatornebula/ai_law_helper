"use strict";

function toRetrievalDocument(document) {
  if (!document || !document.documentId) {
    throw new Error(
      "A valid canonical legal document is required."
    );
  }

  return {
    documentId: document.documentId,

    sourceType: "official_legislation",
    authorityLevel: "primary",

    actName:
      document.act?.name ||
      document.act?.shortName ||
      null,

    chapterNumber:
      document.chapter?.number || null,

    chapterTitle:
      document.chapter?.title || null,

    sectionNumber:
      document.section?.number || null,

    subsection:
      document.subsection?.number || null,

    title:
      document.section?.title || null,

    text: document.text,

    relatedSections:
      document.crossReferences || [],

    jurisdiction:
      document.act?.jurisdiction || "India",

    language: "en",

    sourceAuthority:
      document.source?.authority || null,

    sourceUrl:
      document.source?.url || null,

    effectiveFrom:
      document.version?.effectiveFrom || null,

    effectiveTo:
      document.version?.effectiveTo || null,

    version:
      document.version?.versionId || null,

    verificationStatus:
      document.source?.verificationStatus || "unverified",
  };
}

function toRetrievalDocuments(documents) {
  if (!Array.isArray(documents)) {
    throw new Error(
      "Canonical documents must be an array."
    );
  }

  return documents.map(toRetrievalDocument);
}

module.exports = {
  toRetrievalDocument,
  toRetrievalDocuments,
};