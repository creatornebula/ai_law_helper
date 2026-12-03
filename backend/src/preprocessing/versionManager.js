const {
  generateContentHash,
} = require("./contentHash");

function createNewVersion(oldDocument, newDocument) {
  if (!oldDocument || !newDocument) {
    throw new Error(
      "Both old and new legal documents are required."
    );
  }

  if (
    oldDocument.documentId !==
    newDocument.documentId
  ) {
    throw new Error(
      "Old and new documents must have the same documentId."
    );
  }

  const oldHash = generateContentHash(
    oldDocument.text
  );

  const newHash = generateContentHash(
    newDocument.text
  );

  if (oldHash === newHash) {
    return {
      changed: false,
      version: null,
    };
  }

  const oldVersionId =
    oldDocument.version.versionId;

  const match = oldVersionId.match(/-v(\d+)$/);

  const nextNumber = match
    ? Number(match[1]) + 1
    : 2;

  const newVersionId =
    `${newDocument.documentId}-v${nextNumber}`;

  const version = {
    versionId: newVersionId,
    documentId: newDocument.documentId,
    effectiveFrom:
      newDocument.version.effectiveFrom || null,
    effectiveTo: null,
    contentHash: newHash,
    status: "amended",
    amendmentId:
      newDocument.version.amendmentId || null,
  };

  return {
    changed: true,
    previousVersionId: oldVersionId,
    version,
  };
}

module.exports = {
  createNewVersion,
};