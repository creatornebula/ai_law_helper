const {
  generateContentHash,
} = require("./contentHash");

const {
  getLatestVersion,
} = require("./versionService");

function decideIngestion(document) {
  if (!document || !document.documentId) {
    throw new Error("Valid legal document is required.");
  }

  if (!document.text || typeof document.text !== "string") {
    throw new Error("Legal text is required.");
  }

  const newHash = generateContentHash(document.text);

  const latestVersion =
    getLatestVersion(document.documentId);

  if (!latestVersion) {
    return {
      action: "create",
      reason: "No previous version exists.",
      newHash,
      latestVersion: null,
    };
  }

  if (latestVersion.contentHash === newHash) {
    return {
      action: "skip",
      reason: "Legal text is unchanged.",
      newHash,
      latestVersion,
    };
  }

  return {
    action: "update",
    reason: "Legal text has changed.",
    newHash,
    latestVersion,
  };
}

module.exports = {
  decideIngestion,
};