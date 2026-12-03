const {
  generateContentHash,
} = require("./contentHash");

const PROVISION_TYPES = [
  "section",
  "subsection",
  "proviso",
  "exception",
  "explanation",
  "illustration",
];

const VERSION_STATUSES = [
  "original",
  "amended",
  "repealed",
];

const CHANGE_TYPES = [
  "added",
  "modified",
  "repealed",
  "substituted",
];

function validateLegalDocument(document) {
  if (!document || typeof document !== "object") {
    throw new Error("Legal document must be an object.");
  }

  const required = [
    "documentId",
    "act",
    "section",
    "text",
    "source",
    "version",
  ];

  for (const field of required) {
    if (
      document[field] === undefined ||
      document[field] === null
    ) {
      throw new Error(
        `Missing required field: ${field}`
      );
    }
  }

  if (!document.act.name) {
    throw new Error("Act name is required.");
  }

  if (!document.section.number) {
    throw new Error("Section number is required.");
  }

  if (
    !document.text ||
    typeof document.text !== "string"
  ) {
    throw new Error("Legal text is required.");
  }

  if (
    !document.source.authority ||
    !document.source.url
  ) {
    throw new Error(
      "Source authority and URL are required."
    );
  }

  if (!document.source.verificationStatus) {
    throw new Error(
      "Source verification status is required."
    );
  }

  if (!document.version.versionId) {
    throw new Error("Version ID is required.");
  }

  if (!document.version.contentHash) {
    throw new Error("Content hash is required.");
  }

  if (
    document.provisionType &&
    !PROVISION_TYPES.includes(
      document.provisionType
    )
  ) {
    throw new Error(
      `Invalid provision type: ${document.provisionType}`
    );
  }

  if (
    document.version.status &&
    !VERSION_STATUSES.includes(
      document.version.status
    )
  ) {
    throw new Error(
      `Invalid version status: ${document.version.status}`
    );
  }

  return true;
}

function createLegalDocument(data) {
  const document = {
    documentId: data.documentId,

    act: {
      actId: data.act.actId,
      name: data.act.name,
      shortName: data.act.shortName || null,
      year: data.act.year || null,
      jurisdiction:
        data.act.jurisdiction || "India",
    },

    chapter: {
      number:
        data.chapter?.number || null,
      title:
        data.chapter?.title || null,
    },

    section: {
      number: data.section.number,
      title:
        data.section.title || null,
    },

    subsection: data.subsection || null,

    provisionType:
      data.provisionType || "section",

    text: data.text,

    definitions:
      data.definitions || [],

    crossReferences:
      data.crossReferences || [],

    source: {
      authority: data.source.authority,
      url: data.source.url,
      verificationStatus:
        data.source.verificationStatus,
    },

    version: {
      versionId: data.version.versionId,
      effectiveFrom:
        data.version.effectiveFrom || null,
      effectiveTo:
        data.version.effectiveTo || null,
      contentHash:
        data.version.contentHash ||
        generateContentHash(data.text),
      status:
        data.version.status || "original",
      amendmentId:
        data.version.amendmentId || null,
    },

    amendment:
      data.amendment || null,
  };

  validateLegalDocument(document);

  return document;
}

module.exports = {
  PROVISION_TYPES,
  VERSION_STATUSES,
  CHANGE_TYPES,
  validateLegalDocument,
  createLegalDocument,
};