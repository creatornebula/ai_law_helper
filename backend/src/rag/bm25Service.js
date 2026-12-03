const bm25 = require("wink-bm25-text-search");

const index = bm25();

let documents = new Map();
let initialized = false;

function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
}

function initializeBM25(documentList) {
  index.defineConfig({
    fldWeights: {
      text: 1,
      actName: 2,
      sectionNumber: 3,
      title: 2,
    },
  });

  index.definePrepTasks([
    (text) => tokenize(text),
  ]);

  documents.clear();

  for (const document of documentList) {
    const id = String(document.documentId);

    documents.set(id, document);

    index.addDoc(
      {
        text: document.text || "",
        actName: document.actName || "",
        sectionNumber: document.sectionNumber || "",
        title: document.title || "",
      },
      id
    );
  }

  index.consolidate();

  initialized = true;
}

function searchBM25(query, limit = 5) {
  if (!initialized) {
    throw new Error("BM25 index has not been initialized.");
  }

  const results = index.search(query);

  return results.slice(0, limit).map((result) => {
    const documentId = String(result[0]);
    const score = result[1];

    return {
      documentId,
      score,
      document: documents.get(documentId),
    };
  });
}

module.exports = {
  initializeBM25,
  searchBM25,
};