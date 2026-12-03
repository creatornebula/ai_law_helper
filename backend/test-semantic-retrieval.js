require("dotenv").config();

const { embedText } = require("./src/services/embeddingService");
const { searchDocuments } = require("./src/services/qdrantService");

async function main() {
  try {
    const question =
      "When did the Bharatiya Nyaya Sanhita, 2023 come into effect?";

    console.log("Question:");
    console.log(question);

    console.log("\nGenerating query embedding...");

    const vector = await embedText(question);

    console.log("Embedding dimension:", vector.length);

    console.log("\nSearching Qdrant...");

    const results = await searchDocuments(vector, 5);

    console.log(`\nResults found: ${results.length}`);

    for (const result of results) {
      console.log("\n------------------------------");

      console.log("Score:", result.score);
      console.log("Act:", result.payload.actName);
      console.log("Section:", result.payload.sectionNumber);
      console.log("Title:", result.payload.title);
      console.log("Text:", result.payload.text);
      console.log("Source:", result.payload.sourceAuthority);
      console.log("Verification:", result.payload.verificationStatus);
    }
  } catch (error) {
    console.error("Retrieval test failed:", error);
    process.exit(1);
  }
}

main();