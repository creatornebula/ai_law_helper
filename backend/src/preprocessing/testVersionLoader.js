const {
  saveVersionRecord,
  loadVersionHistory,
  getLatestVersion,
} = require("./versionService");

const version = {
  versionId: "bns-2023-section-1-v1",
  documentId: "bns-2023-section-1",
  effectiveFrom: "2024-07-01",
  effectiveTo: null,
  contentHash:
    "test-real-structure-only",
  status: "original",
  amendmentId: null,
};

saveVersionRecord(version);

const history = loadVersionHistory(
  "bns-2023-section-1"
);

const latest = getLatestVersion(
  "bns-2023-section-1"
);

console.log(
  "Version history loading:",
  history.length === 1
    ? "SUCCESS"
    : "FAILED"
);

console.log(
  "Latest version:",
  latest.versionId
);