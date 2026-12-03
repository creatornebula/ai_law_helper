const {
  generateContentHash,
} = require("./contentHash");

function detectContentChange(oldDocument, newDocument) {
  if (!oldDocument || !newDocument) {
    throw new Error(
      "Both old and new legal documents are required."
    );
  }

  const oldHash = generateContentHash(oldDocument.text);
  const newHash = generateContentHash(newDocument.text);

  return {
    changed: oldHash !== newHash,
    oldHash,
    newHash,
  };
}

module.exports = {
  detectContentChange,
};