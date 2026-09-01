const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const EMBEDDING_MODEL =
  process.env.EMBEDDING_MODEL || "qwen3-embedding:0.6b";

/**
 * Generate a 1024-dimensional embedding using Ollama.
 *
 * @param {string} text
 * @returns {Promise<number[]>}
 */
async function embedText(text) {
  if (!text || typeof text !== "string") {
    throw new Error("Text is required for embedding.");
  }

  const response = await fetch(`${OLLAMA_URL}/api/embed`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: EMBEDDING_MODEL,
      input: text,
    }),
  });

  if (!response.ok) {
    throw new Error(`Ollama embedding request failed: HTTP ${response.status}`);
  }

  const data = await response.json();

  if (
    !data.embeddings ||
    !Array.isArray(data.embeddings) ||
    !Array.isArray(data.embeddings[0])
  ) {
    throw new Error("Ollama returned an invalid embedding response.");
  }

  const embedding = data.embeddings[0];

  if (embedding.length !== 1024) {
    throw new Error(
      `Unexpected embedding dimension: ${embedding.length}. Expected 1024.`
    );
  }

  return embedding;
}

module.exports = {
  embedText,
};