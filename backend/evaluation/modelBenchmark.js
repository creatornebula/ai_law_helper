"use strict";

const { initializeLegalData } = require("../src/rag/legalDataRuntime");
const {
  hybridSearchWithConfidence,
} = require("../src/rag/hybridRetrievalService");

const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";

const MODELS = [
  "qwen3:4b",
  "qwen3:4b-instruct-2507-q4_K_M",
  "kartikm7/indian-lawen2-1.5b:latest",
];

const QUESTIONS = [
  "What is theft under BNS Section 303?",
  "What is the punishment for theft under BNS Section 303?",
  "What is the punishment under BNS Section 122 for causing grievous hurt on grave and sudden provocation?",
  "What does Section 303 say about consent?",
  "What happens to property attached to the earth under Section 303?",
];

function buildPrompt(question, sources) {
  const context = sources
    .map((source, index) => {
      return [
        `VERIFIED SOURCE ${index + 1}`,
        `documentId: ${source.documentId}`,
        `Section: ${source.sectionNumber}`,
        `Title: ${source.title || "Untitled"}`,
        `Text:`,
        source.text,
      ].join("\n");
    })
    .join("\n\n---\n\n");

  return `
You are an Indian legal information assistant.

Answer ONLY using the verified legal sources below.

Rules:
1. Do not use outside legal knowledge.
2. Do not invent legal provisions.
3. Preserve relevant exceptions, provisos, explanations, and conditions.
4. Return ONLY valid JSON.
5. Use exactly this structure:

{
  "answer": "concise answer",
  "citations": [
    {
      "documentId": "exact documentId from the sources",
      "sectionNumber": "exact section number"
    }
  ]
}

6. Every citation documentId must exactly match a supplied source.
7. Do not use labels such as "Source 1".
8. If the sources are insufficient, say so and return an empty citations array.

QUESTION:
${question}

VERIFIED SOURCES:
${context}
`.trim();
}

async function generate(model, question, sources) {
  const prompt = buildPrompt(question, sources);

  const start = Date.now();

  const response = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      format: {
        type: "object",
        properties: {
          answer: {
            type: "string",
          },
          citations: {
            type: "array",
            items: {
              type: "object",
              properties: {
                documentId: {
                  type: "string",
                },
                sectionNumber: {
                  type: "string",
                },
              },
              required: ["documentId", "sectionNumber"],
            },
          },
        },
        required: ["answer", "citations"],
      },
      stream: false,
    }),
  });

  const elapsedMs = Date.now() - start;

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = await response.json();
  const raw = data.message?.content || "";

  let parsed = null;
  let jsonValid = false;

  try {
    parsed = JSON.parse(raw.trim());
    jsonValid =
      parsed &&
      typeof parsed.answer === "string" &&
      Array.isArray(parsed.citations);
  } catch {
    jsonValid = false;
  }

  return {
    elapsedMs,
    jsonValid,
    answer: parsed?.answer || raw,
    citations: parsed?.citations || [],
  };
}

(async () => {
  initializeLegalData();

  console.log("\nMODEL BENCHMARK");
  console.log("================\n");

  for (const model of MODELS) {
    console.log(`\n######## ${model} ########\n`);

    for (const question of QUESTIONS) {
      console.log(`QUESTION: ${question}`);

      try {
        const retrieval = await hybridSearchWithConfidence(question, 5, {
          expandReferences: true,
        });

        const sources = retrieval.results.filter(
          (source) => source.verificationStatus === "verified",
        );

        const result = await generate(model, question, sources);

        const validCitationIds = new Set(
          sources.map((source) => source.documentId),
        );

        const citationAccuracy =
          result.citations.length > 0 &&
          result.citations.every((citation) => {
            const source = sources.find(
              (item) => item.documentId === citation.documentId,
            );

            if (!source) return false;

            // Citation must identify the source's actual section,
            // not a subsection number accidentally placed here.
            return (
              String(citation.sectionNumber) === String(source.sectionNumber)
            );
          });

        console.log(`JSON valid: ${result.jsonValid}`);

        console.log(`Citation IDs valid: ${citationAccuracy}`);

        console.log(`Latency: ${result.elapsedMs} ms`);

        console.log(`Citations:`, result.citations);

        console.log(`Answer: ${result.answer}\n`);
      } catch (error) {
        console.log(`ERROR: ${error.message}\n`);
      }
    }
  }
})();
