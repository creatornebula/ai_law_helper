"use strict";

let graph = null;

function setCrossReferenceGraph(value) {
  if (!value || !Array.isArray(value.edges)) {
    throw new Error(
      "A valid cross-reference graph is required."
    );
  }

  graph = value;
}

function getCrossReferenceGraph() {
  if (!graph) {
    throw new Error(
      "Cross-reference graph has not been initialized."
    );
  }

  return graph;
}

function isCrossReferenceGraphInitialized() {
  return graph !== null;
}

module.exports = {
  setCrossReferenceGraph,
  getCrossReferenceGraph,
  isCrossReferenceGraphInitialized,
};