const fs = require("fs");
const path = require("path");

const {
  generateContentHash,
} = require("./contentHash");

const METADATA_DIR = path.join(
  __dirname,
  "../../../legal-data/metadata"
);

function getVersionFilePath(documentId) {
  return path.join(
    METADATA_DIR,
    `${documentId}.versions.json`
  );
}

function createVersionRecord(document) {
  if (!document || !document.documentId) {
    throw new Error("Valid legal document is required.");
  }

  if (!document.text || typeof document.text !== "string") {
    throw new Error("Legal text is required.");
  }

  const contentHash = generateContentHash(document.text);

  return {
    versionId: document.version.versionId,
    documentId: document.documentId,
    effectiveFrom: document.version.effectiveFrom || null,
    effectiveTo: document.version.effectiveTo || null,
    contentHash,
    status: document.version.status || "original",
    amendmentId: document.version.amendmentId || null,
  };
}

function loadVersionHistory(documentId) {
  if (!documentId) {
    throw new Error("documentId is required.");
  }

  const filePath = getVersionFilePath(documentId);

  if (!fs.existsSync(filePath)) {
    return [];
  }

  const versions = JSON.parse(
    fs.readFileSync(filePath, "utf8")
  );

  if (!Array.isArray(versions)) {
    throw new Error(
      `Invalid version history file: ${filePath}`
    );
  }

  return versions;
}

function saveVersionRecord(versionRecord) {
  if (!versionRecord || !versionRecord.documentId) {
    throw new Error("Valid version record is required.");
  }

  fs.mkdirSync(METADATA_DIR, {
    recursive: true,
  });

  const filePath = getVersionFilePath(
    versionRecord.documentId
  );

  const versions = loadVersionHistory(
    versionRecord.documentId
  );

  const existingIndex = versions.findIndex(
    (version) =>
      version.versionId === versionRecord.versionId
  );

  if (existingIndex >= 0) {
    versions[existingIndex] = versionRecord;
  } else {
    versions.push(versionRecord);
  }

  fs.writeFileSync(
    filePath,
    JSON.stringify(versions, null, 2),
    "utf8"
  );

  return filePath;
}

function getLatestVersion(documentId) {
  const versions = loadVersionHistory(documentId);

  if (versions.length === 0) {
    return null;
  }

  return versions[versions.length - 1];
}

module.exports = {
  createVersionRecord,
  loadVersionHistory,
  saveVersionRecord,
  getLatestVersion,
};