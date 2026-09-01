require("dotenv").config();

const { embedText } = require("./src/services/embeddingService");

async function main() {
  try {
    const text = "What is an FIR in India?";

    console.log("Generating embedding...");
    const embedding = await embedText(text);

    console.log("Embedding generated successfully.");
    console.log("Dimension:", embedding.length);
    console.log("First 5 values:", embedding.slice(0, 5));
  } catch (error) {
    console.error("Embedding test failed:", error.message);
    process.exit(1);
  }
}

main();