require("dotenv").config();

const {
  retrieveLegalDocuments,
} = require("./src/rag/retrievalService");

async function main() {
  try {
    const question =
      "When did the Bharatiya Nyaya Sanhita, 2023 come into effect?";

    console.log("Question:", question);

    const results = await retrieveLegalDocuments(question, 5);

    console.log("\nRelevant verified provisions:", results.length);

    for (const result of results) {
      console.log("\n------------------------------");
      console.log("Score:", result.score);
      console.log("Act:", result.actName);
      console.log("Section:", result.sectionNumber);
      console.log("Title:", result.title);
      console.log("Text:", result.text);
      console.log("Source:", result.sourceAuthority);
      console.log("Verification:", result.verificationStatus);
    }
  } catch (error) {
    console.error("Retrieval service test failed:", error);
    process.exit(1);
  }
}

main();