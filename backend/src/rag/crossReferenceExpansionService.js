"use strict";

const { getCrossReferenceGraph } = require("./crossReferenceGraphStore");
const { getDocument } = require("./legalDocumentRepository");

function expandDocumentReferences(documentId) {
  const graph = getCrossReferenceGraph();

  const edges = graph.edges.filter(
    (edge) =>
      edge.sourceDocumentId === documentId &&
      edge.resolutionStatus === "resolved" &&
      edge.targetDocumentId
  );

  const documents = [];

  for (const edge of edges) {
    const document = getDocument(edge.targetDocumentId);

    if (!document) {
      continue;
    }

    documents.push({
      documentId: document.documentId,
      actName: document.actName,
      sectionNumber: document.sectionNumber,
      title: document.title,
      text: document.text,
      sourceAuthority: document.sourceAuthority,
      sourceUrl: document.sourceUrl,
      verificationStatus: document.verificationStatus,
      reference: {
        type: edge.type,
        originalText: edge.originalText,
        sectionNumber: edge.sectionNumber,
        subsectionNumber: edge.subsectionNumber || null,
      },
    });
  }

  return documents;
}

module.exports = {
  expandDocumentReferences,
};