const crypto = require("crypto");

function generateContentHash(text) {
  if (!text || typeof text !== "string") {
    throw new Error(
      "Legal text is required to generate a content hash."
    );
  }

  return crypto
    .createHash("sha256")
    .update(text, "utf8")
    .digest("hex");
}

module.exports = {
  generateContentHash,
};