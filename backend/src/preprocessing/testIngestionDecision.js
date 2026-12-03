const fs = require("fs");
const path = require("path");

const {
  createLegalDocument,
} = require("./legalSchema");

const {
  decideIngestion,
} = require("./ingestionDecision");

const filePath = path.join(
  __dirname,
  "../../../legal-data/processed/bns/bns-2023-section-1.json"
);

const data = JSON.parse(
  fs.readFileSync(filePath, "utf8")
);

const document = createLegalDocument(data);

const result = decideIngestion(document);

console.log(
  "Ingestion decision:",
  result.action
);

console.log(
  "Reason:",
  result.reason
);

console.log(
  "Latest version:",
  result.latestVersion.versionId
);