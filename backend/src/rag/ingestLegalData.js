"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

require("dotenv").config({
  path: path.join(__dirname, "../../.env"),
});

const {
  toRetrievalDocuments,
} = require("./canonicalToRetrievalDocument");

const {
  chunkLegalDocument,
} = require("./legalChunker");

const {
  embedText,
} = require("../services/embeddingService");

const {
  upsertDocument,
} = require("../services/qdrantService");

const CANONICAL_FILE = path.join(
  __dirname,
  "../../../legal-data/processed/bns/bns-2023-canonical.json"
);

function createDeterministicPointId(chunkId) {
  const hash = crypto
    .createHash("sha256")
    .update(chunkId, "utf8")
    .digest("hex");

  const hex = hash.slice(0, 32);

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    "5" + hex.slice(13, 16),
    ((parseInt(hex.slice(16, 18), 16) & 0x3f) | 0x80)
      .toString(16)
      .padStart(2, "0") + hex.slice(18, 20),
    hex.slice(20, 32),
  ].join("-");
}

async function main() {
  if (!fs.existsSync(CANONICAL_FILE)) {
    throw new Error(
      `Canonical legal data not found: ${CANONICAL_FILE}`
    );
  }

  const data = JSON.parse(
    fs.readFileSync(CANONICAL_FILE, "utf8")
  );

  if (!Array.isArray(data.documents)) {
    throw new Error(
      "Canonical legal data must contain a documents array."
    );
  }

  console.log(
    `Canonical documents found: ${data.documents.length}`
  );

  const retrievalDocuments =
    toRetrievalDocuments(data.documents);

  console.log(
    `Retrieval documents prepared: ${retrievalDocuments.length}`
  );

  let totalChunks = 0;

  for (const document of retrievalDocuments) {
    const chunks = chunkLegalDocument(document);

    for (const chunk of chunks) {
      const embeddingText =
        `${chunk.expandedContext}\n${chunk.text}`;

      console.log(
        `Embedding ${chunk.chunkId}...`
      );

      const vector = await embedText(embeddingText);

      if (vector.length !== 1024) {
        throw new Error(
          `Invalid embedding dimension for ${chunk.chunkId}: ${vector.length}`
        );
      }

      const pointId =
        createDeterministicPointId(chunk.chunkId);

      await upsertDocument(
        pointId,
        vector,
        chunk
      );

      totalChunks++;

      console.log(
        `Stored ${chunk.chunkId}`
      );
    }
  }

  console.log(
    `\nIngestion SUCCESS`
  );

  console.log(
    `Documents: ${retrievalDocuments.length}`
  );

  console.log(
    `Chunks: ${totalChunks}`
  );
}

main().catch((error) => {
  console.error("\nINGESTION FAILED");
  console.error(error);
  process.exit(1);
});