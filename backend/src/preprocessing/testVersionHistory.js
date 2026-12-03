const {
  saveVersionRecord,
} = require("./versionService");

const version1 = {
  versionId: "bns-2023-section-1-v1",
  documentId: "bns-2023-section-1",
  effectiveFrom: "2024-07-01",
  effectiveTo: "2025-12-31",
  contentHash:
    "hash-version-1",
  status: "original",
  amendmentId: null,
};

const version2 = {
  versionId: "bns-2023-section-1-v2",
  documentId: "bns-2023-section-1",
  effectiveFrom: "2026-01-01",
  effectiveTo: null,
  contentHash:
    "hash-version-2",
  status: "amended",
  amendmentId: "test-amendment-1",
};

const path1 = saveVersionRecord(version1);
const path2 = saveVersionRecord(version2);

console.log(
  "Version history save: SUCCESS"
);

console.log("Metadata file:", path2);