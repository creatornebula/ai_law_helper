const PAGE_MARKER_REGEX =
  /--\s*\d+\s+of\s+\d+\s*--\s*\r?\n\s*\d+/g;

function cleanPdfText(text) {
  if (!text || typeof text !== "string") {
    throw new Error("PDF text must be a non-empty string.");
  }

  let cleaned = text;

  cleaned = cleaned.replace(PAGE_MARKER_REGEX, "");

  // Normalize common PDF UTF-8 mojibake.
  cleaned = cleaned
    .replace(/â€“/g, "–")
    .replace(/â€”/g, "—")
    .replace(/â€œ/g, "“")
    .replace(/â€\x9d/g, "”")
    .replace(/â€˜/g, "‘")
    .replace(/â€™/g, "’");

  cleaned = cleaned
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return cleaned;
}

module.exports = {
  cleanPdfText,
};