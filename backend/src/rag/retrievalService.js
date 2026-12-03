const { embedText } = require("../services/embeddingService");
const { searchDocuments } = require("../services/qdrantService");

const MINIMUM_SCORE = 0;

async function retrieveLegalDocuments(question, limit = 5) {
  if (!question || typeof question !== "string") {
    throw new Error("Legal question is required.");
  }

  const queryVector = await embedText(question);

  const results = await searchDocuments(queryVector, limit);

  const verifiedResults = results.filter(
    (result) =>
      result.payload &&
      result.payload.verificationStatus === "verified"
  );

  const relevantResults = verifiedResults.filter(
    (result) => result.score >= MINIMUM_SCORE
  );

  return relevantResults.map((result) => ({
    score: result.score,
    documentId: result.payload.documentId,
    actName: result.payload.actName,
    sectionNumber: result.payload.sectionNumber,
    title: result.payload.title,
    text: result.payload.text,
    sourceAuthority: result.payload.sourceAuthority,
    sourceUrl: result.payload.sourceUrl,
    verificationStatus: result.payload.verificationStatus,
  }));
}

module.exports = {
  retrieveLegalDocuments,
};