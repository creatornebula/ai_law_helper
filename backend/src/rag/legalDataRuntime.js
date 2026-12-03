
"use strict";



const fs = require("fs");
const path = require("path");

const {
  addDocuments,
  getDocumentCount,
} = require("./legalDocumentRepository");

const {
  initializeKeywordSearch,
} = require("./hybridRetrievalService");

const {
  buildCrossReferenceGraph,
} = require("../preprocessing/crossReferenceNormalizer");

const {
  toRetrievalDocuments,
} = require("./canonicalToRetrievalDocument");

const {
  setCrossReferenceGraph,
} = require("./crossReferenceGraphStore");

const CANONICAL_FILE = path.join(
  __dirname,
  "../../../legal-data/processed/bns/bns-2023-canonical.json"
);

let crossReferenceGraph = null;
let canonicalDocuments = [];
let initialized = false;

function loadCanonicalDocuments() {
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

  return data.documents;
}

function initializeLegalData() {
  if (initialized) {
    return;
  }

  canonicalDocuments = loadCanonicalDocuments();

  const retrievalDocuments =
    toRetrievalDocuments(canonicalDocuments);

  addDocuments(retrievalDocuments);

  initializeKeywordSearch(retrievalDocuments);

  crossReferenceGraph = buildCrossReferenceGraph(canonicalDocuments);
  setCrossReferenceGraph(crossReferenceGraph);

  initialized = true;

  console.log(
    `Canonical legal documents loaded: ${canonicalDocuments.length}`
  );

  console.log(
    `Retrieval documents loaded: ${getDocumentCount()}`
  );

  console.log(
    `Cross-reference graph edges: ${crossReferenceGraph.stats.edges}`
  );

  console.log(
    `Cross-reference graph problems: ${crossReferenceGraph.stats.problems}`
  );
}

function getCrossReferenceGraph() {
  if (!initialized) {
    throw new Error(
      "Legal data has not been initialized."
    );
  }

  return crossReferenceGraph;
}

function getCanonicalDocuments() {
  if (!initialized) {
    throw new Error(
      "Legal data has not been initialized."
    );
  }

  return canonicalDocuments;
}

module.exports = {
  initializeLegalData,
  getCrossReferenceGraph,
  getCanonicalDocuments,
};