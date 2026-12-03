const REQUIRED_FIELDS = [
  "documentId",
  "sourceType",
  "authorityLevel",
  "actName",
  "sectionNumber",
  "text",
  "jurisdiction",
  "sourceAuthority",
  "sourceUrl",
  "effectiveFrom",
  "verificationStatus",
];

function validateLegalDocument(document) {
  if (!document || typeof document !== "object") {
    throw new Error("Legal document must be an object.");
  }

  for (const field of REQUIRED_FIELDS) {
    if (
      document[field] === undefined ||
      document[field] === null ||
      document[field] === ""
    ) {
      throw new Error(`Missing required legal document field: ${field}`);
    }
  }

  if (typeof document.text !== "string") {
    throw new Error("Legal document text must be a string.");
  }

  if (!Array.isArray(document.relatedSections)) {
    document.relatedSections = [];
  }

  if (!document.language) {
    document.language = "en";
  }

  if (!document.jurisdiction) {
    document.jurisdiction = "India";
  }

  return true;
}

module.exports = {
  REQUIRED_FIELDS,
  validateLegalDocument,
};