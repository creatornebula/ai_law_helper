const fs = require("fs");

const {
  createLegalDocument,
} = require("./legalSchema");

const {
  createVersionRecord,
  saveVersionRecord,
} = require("./versionService");

const filePath =
  "../../../legal-data/processed/bns/bns-2023-section-1.json";

const data = JSON.parse(
  fs.readFileSync(
    require("path").join(__dirname, filePath),
    "utf8"
  )
);

const document = createLegalDocument(data);

const version = createVersionRecord(document);

const savedPath = saveVersionRecord(version);

console.log("Version record creation: SUCCESS");
console.log(JSON.stringify(version, null, 2));
console.log("Saved to:", savedPath);