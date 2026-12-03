const {
  createNewVersion,
} = require("./versionManager");

const oldDocument = {
  documentId: "bns-2023-section-1",
  text: "Original legal text.",
  version: {
    versionId: "bns-2023-section-1-v1",
    effectiveFrom: "2024-07-01",
    status: "original",
    amendmentId: null,
  },
};

const newDocument = {
  documentId: "bns-2023-section-1",
  text: "Modified legal text.",
  version: {
    versionId: "bns-2023-section-1-v1",
    effectiveFrom: "2026-01-01",
    status: "amended",
    amendmentId: "test-amendment-1",
  },
};

const result = createNewVersion(
  oldDocument,
  newDocument
);

console.log(
  "Version change detection:",
  result.changed === true
    ? "SUCCESS"
    : "FAILED"
);

console.log(
  "Previous version:",
  result.previousVersionId
);

console.log(
  "New version:",
  result.version.versionId
);

console.log(
  "New status:",
  result.version.status
);

console.log(
  "New hash:",
  result.version.contentHash
);