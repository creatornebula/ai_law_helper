"use strict";



const fs = require("fs");
const path = require("path");

const {
  hybridSearchWithConfidence,
} = require("../src/rag/hybridRetrievalService");

const { initializeLegalData } = require("../src/rag/legalDataRuntime");

const datasetPath = path.join(__dirname, "legalQuestions.json");
const questions = JSON.parse(fs.readFileSync(datasetPath, "utf8"));

async function run() {
  await initializeLegalData();

  const results = [];

  for (const item of questions) {
    console.log(`\nTesting: ${item.id}`);
    console.log(`Question: ${item.question}`);

    try {
      const {
        results: retrieved,
        confidence,
        isConfident,
        ...meta
      } = await hybridSearchWithConfidence(item.question, 5, {
        expandReferences: true,
      });

      const passed =
        item.expected === "answer"
          ? isConfident && retrieved.length > 0
          : !isConfident || retrieved.length === 0;

      results.push({
        id: item.id,
        category: item.category,
        expected: item.expected,
        passed,
        confidence,
        isConfident,
        retrievedCount: retrieved.length,
        topDocument: retrieved[0]?.documentId || null,
        fallbackExpected: item.expected === "fallback",
        meta,
      });

      console.log(`Confidence: ${confidence}`);
      console.log(`Confident: ${isConfident}`);
      console.log(`Retrieved: ${retrieved.length}`);
      console.log(`Result: ${passed ? "PASS" : "FAIL"}`);
    } catch (error) {
      results.push({
        id: item.id,
        category: item.category,
        expected: item.expected,
        passed: false,
        error: error.message,
      });

      console.error(`ERROR: ${error.message}`);
    }
  }

  const passed = results.filter((r) => r.passed).length;
  const failed = results.length - passed;

  console.log("\n==============================");
  console.log("LEGAL RETRIEVAL EVALUATION");
  console.log("==============================");
  console.log(`Total:  ${results.length}`);
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Accuracy: ${((passed / results.length) * 100).toFixed(1)}%`);

  console.log("\nDetailed results:");
  console.table(
    results.map((r) => ({
      id: r.id,
      expected: r.expected,
      passed: r.passed,
      confidence:
        typeof r.confidence === "number" ? r.confidence.toFixed(3) : "-",
      isConfident: r.isConfident ?? "-",
      retrieved: r.retrievedCount ?? "-",
      topDocument: r.topDocument ?? "-",
    })),
  );

  const outputPath = path.join(__dirname, "evaluationResults.json");

  fs.writeFileSync(outputPath, JSON.stringify(results, null, 2), "utf8");

  console.log(`\nSaved results to: ${outputPath}`);
}

run().catch((error) => {
  console.error("Evaluation failed:", error);
  process.exit(1);
});
