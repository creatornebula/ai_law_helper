const documents = new Map();

function addDocument(document) {
  if (!document || !document.documentId) {
    throw new Error("A valid document with documentId is required.");
  }

  documents.set(document.documentId, document);
}

function addDocuments(documentList) {
  if (!Array.isArray(documentList)) {
    throw new Error("Document list must be an array.");
  }

  for (const document of documentList) {
    addDocument(document);
  }
}

function getDocument(documentId) {
  return documents.get(documentId) || null;
}

function getAllDocuments() {
  return Array.from(documents.values());
}

function getDocumentCount() {
  return documents.size;
}

function getSectionDocument(sectionNumber) {
  const target = String(sectionNumber);

  for (const document of documents.values()) {
    if (
      document.sectionNumber === target &&
      document.documentId === `bns-2023-section-${target}`
    ) {
      return document;
    }
  }

  return null;
}

module.exports = {
  addDocument,
  addDocuments,
  getDocument,
  getAllDocuments,
  getDocumentCount,
  getSectionDocument,
};
