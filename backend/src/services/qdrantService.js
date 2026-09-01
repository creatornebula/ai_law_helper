const { QdrantClient } = require("@qdrant/js-client-rest");

const client = new QdrantClient({
  url: process.env.QDRANT_URL || "http://localhost:6333",
});

const COLLECTION_NAME =
  process.env.QDRANT_COLLECTION || "legal_documents";

async function upsertDocument(id, vector, payload) {
  await client.upsert(COLLECTION_NAME, {
    wait: true,
    points: [
      {
        id,
        vector,
        payload,
      },
    ],
  });
}

async function searchDocuments(vector, limit = 5) {
  const result = await client.query(COLLECTION_NAME, {
    query: vector,
    limit,
    with_payload: true,
  });

  return result.points;
}

module.exports = {
  upsertDocument,
  searchDocuments,
};