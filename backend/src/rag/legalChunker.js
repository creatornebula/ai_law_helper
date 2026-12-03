const MAX_CHARS = 2000;

function buildContext(document) {
  const contextParts = [];

  if (document.actName) {
    contextParts.push(`Act: ${document.actName}`);
  }

  if (document.chapterNumber || document.chapterTitle) {
    contextParts.push(
      `Chapter ${document.chapterNumber || ""}: ${
        document.chapterTitle || ""
      }`.trim()
    );
  }

  if (document.sectionNumber) {
    contextParts.push(`Section ${document.sectionNumber}`);
  }

  if (document.title) {
    contextParts.push(`Title: ${document.title}`);
  }

  return contextParts.join(" | ");
}

function createLegalChunk(document) {
  const context = buildContext(document);

  return {
    chunkId: `${document.documentId}-chunk-1`,

    documentId: document.documentId,

    sourceType: document.sourceType,
    authorityLevel: document.authorityLevel,

    actName: document.actName,

    chapterNumber: document.chapterNumber || null,
    chapterTitle: document.chapterTitle || null,

    sectionNumber: document.sectionNumber,
    subsection: document.subsection || null,

    title: document.title || null,

    text: document.text,

    expandedContext: context,

    relatedSections: document.relatedSections || [],

    jurisdiction: document.jurisdiction || "India",
    language: document.language || "en",

    sourceAuthority: document.sourceAuthority,
    sourceUrl: document.sourceUrl,

    effectiveFrom: document.effectiveFrom,
    effectiveTo: document.effectiveTo || null,

    version: document.version || null,

    verificationStatus: document.verificationStatus,
  };
}

function chunkLegalDocument(document) {
  if (!document.text || typeof document.text !== "string") {
    throw new Error("Legal document text is required.");
  }

  /*
   * For the first version, preserve the complete legal provision.
   * Later, long provisions will be split by legal subclauses
   * instead of arbitrary character boundaries.
   */

  if (document.text.length <= MAX_CHARS) {
    return [createLegalChunk(document)];
  }

  console.warn(
    `Long legal provision detected: ${document.documentId}.`
  );

  return [createLegalChunk(document)];
}

module.exports = {
  chunkLegalDocument,
};