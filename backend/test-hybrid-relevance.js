"use strict";

require("dotenv").config();

const {
  hybridSearchWithConfidence,
} = require("./src/rag/hybridRetrievalService");

const { initializeLegalData } = require("./src/rag/legalDataRuntime");

async function main() {
  await initializeLegalData();

  const question =
    "What is the punishment for a second conviction for theft under Section 303(2) of the Bharatiya Nyaya Sanhita?";

  const { results, confidence, diagnostics } =
    await hybridSearchWithConfidence(question, 5, {
      expandReferences: true,
    });

  console.log("Question:", question);
  console.log("Confidence:", confidence);
  console.log("Diagnostics:", JSON.stringify(diagnostics, null, 2));
  console.log("\nRanked sources:");

  for (const [index, source] of results.entries()) {
    console.log(
      `${index + 1}. ${source.documentId} | Section ${source.sectionNumber} | ${source.title}`,
    );
  }

  const target = results.find(
    (source) => source.documentId === "bns-2023-section-303-subsection-2",
  );

  if (!target) {
    throw new Error("Expected Section 303(2) was not retrieved.");
  }

  console.log("\nPASS: Section 303(2) was retrieved.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});