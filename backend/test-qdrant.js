require("dotenv").config();

const { embedText } = require("./src/services/embeddingService");
const {
  upsertDocument,
  searchDocuments,
} = require("./src/services/qdrantService");

async function main() {
  try {
    const text =
      "This is a test document for the AI Law Helper retrieval system. It is not legal advice and is not an authoritative legal provision.";

    console.log("Generating embedding...");
    const vector = await embedText(text);

    console.log("Storing test document in Qdrant...");

    await upsertDocument(1, vector, {
     sourceType: "test",
     authorityLevel: 0,
     title: "AI Law Helper RAG Test Document",
     text,
     verificationStatus: "test-only",
    });

    console.log("Searching Qdrant...");

    const query =
      "What document is being used to test the legal retrieval system?";

    const queryVector = await embedText(query);

    const results = await searchDocuments(queryVector, 3);

    console.log("\nSearch results:");

    for (const result of results) {
      console.log({
        score: result.score,
        id: result.id,
        payload: result.payload,
      });
    }
  } catch (error) {
    console.error("Qdrant test failed:", error);
    process.exit(1);
  }
}

main();