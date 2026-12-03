const path = require("path");

const {
  processCanonicalDocument,
} = require("./processCanonicalDocument");

const filePath = path.join(
  __dirname,
  "../../../legal-data/processed/bns/bns-2023-section-1.json"
);

const result =
  processCanonicalDocument(filePath);

console.log(
  "Canonical processing: SUCCESS"
);

console.log(
  "Document:",
  result.document.documentId
);

console.log(
  "Version:",
  result.version.versionId
);

console.log(
  "Content hash:",
  result.version.contentHash
);

console.log(
  "Metadata saved to:",
  result.metadataPath
);