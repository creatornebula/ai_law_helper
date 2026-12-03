"use strict";

const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";

const CHAT_MODEL = process.env.CHAT_MODEL || "qwen3:4b";

const LEGAL_ANSWER_SCHEMA = {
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
};

async function generateLegalAnswer(question, sources) {
  if (!question || typeof question !== "string") {
    throw new Error("Legal question is required.");
  }

  if (!Array.isArray(sources) || sources.length === 0) {
    throw new Error("At least one verified legal source is required.");
  }

  const context = sources
    .map((source, index) => {
      return [
        `VERIFIED SOURCE ${index + 1}`,
        `documentId: ${source.documentId}`,
        `Act: ${source.actName || "Unknown"}`,
        `Section: ${source.sectionNumber || "Unknown"}`,
        `Title: ${source.title || "Untitled"}`,
        `Source authority: ${source.sourceAuthority || "Unknown"}`,
        `Verification status: ${source.verificationStatus || "Unknown"}`,
        `Text:`,
        source.text,
      ].join("\n");
    })
    .join("\n\n---\n\n");

  const prompt = `
You are an Indian legal information assistant.

Answer the user's question ONLY using the verified legal sources below.

Rules:
1. Do not use outside legal knowledge.
2. Do not invent legal provisions.
3. Do not invent documentIds.
4. Every citation documentId MUST exactly match a documentId listed in the verified sources.
5. Copy the citation's documentId and section information from the SAME verified source record.
6. The sectionNumber field must contain ONLY the section number, such as "303", not "303(1)" or "303(2)".
7. If a source documentId ends in "-subsection-1", its citation must use sectionNumber "303" for Section 303, and its answer text may cite Section 303(1) only when that source supports subsection 1.
8. Never pair a section-level documentId with a subsection-specific citation in the citations array. Only cite sources that actually support the answer.


Return the answer using the required JSON structure.

USER QUESTION:
${question}

VERIFIED LEGAL SOURCES:
${context}
`.trim();

  const response = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: CHAT_MODEL,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      format: LEGAL_ANSWER_SCHEMA,
      stream: false,
      keep_alive: "10m",
    }),
  });

  if (!response.ok) {
    throw new Error(`Ollama chat request failed: HTTP ${response.status}`);
  }

  const data = await response.json();

  if (!data.message || typeof data.message.content !== "string") {
    throw new Error("Ollama returned an invalid chat response.");
  }

  let parsed;

  try {
    parsed = JSON.parse(data.message.content.trim());
  } catch (error) {
    throw new Error(
      "Ollama returned invalid JSON for legal answer generation.",
    );
  }

  if (
    !parsed ||
    typeof parsed.answer !== "string" ||
    !Array.isArray(parsed.citations)
  ) {
    throw new Error("Ollama returned an invalid legal answer structure.");
  }

  return {
    answer: parsed.answer.trim(),
    citations: parsed.citations,
    model: CHAT_MODEL,
    sourceCount: sources.length,
  };
}

module.exports = {
  generateLegalAnswer,
};
