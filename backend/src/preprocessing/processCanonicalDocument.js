const fs = require("fs");
const path = require("path");

const {
  createLegalDocument,
} = require("./legalSchema");

const {
  createVersionRecord,
  saveVersionRecord,
} = require("./versionService");

function processCanonicalDocument(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(
      `Canonical document not found: ${filePath}`
    );
  }

  const raw = fs.readFileSync(filePath, "utf8");

  const data = JSON.parse(raw);

  const document = createLegalDocument(data);

  const version = createVersionRecord(document);

  const metadataPath =
    saveVersionRecord(version);

  return {
    document,
    version,
    metadataPath,
  };
}

module.exports = {
  processCanonicalDocument,
};