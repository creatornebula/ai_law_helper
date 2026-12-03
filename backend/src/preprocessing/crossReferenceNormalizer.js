"use strict";

/**
 * Cross-reference normalizer.
 *
 * Turns the raw reference strings stored on canonical legal documents
 * ("sections 9, 49 and 50", "sub-section (2) of section 330",
 *  "section 474 of the Bharatiya Nagarik Suraksha Sanhita, 2023") into graph edges.
 *
 * Rules that make it safe for a legal graph:
 *   1. A reference is only an internal edge when it provably points into the same Act.
 *      Anything naming another Act is external - never guessed to be internal.
 *   2. Nothing disappears silently. A reference that cannot be understood becomes an
 *      "unresolved"/"invalid" record with a reason.
 *   3. Internal targets are checked against the real documents and carry the target
 *      documentId; a target that does not exist is "unresolved", not "resolved".
 *
 * resolutionStatus:
 *   resolved    internal target found among the supplied documents
 *   external    points into another Act (not indexed here)
 *   unresolved  looks internal/valid but the target could not be confirmed
 *   invalid     malformed (e.g. "sections 400 to 200")
 */

const RESOLUTION = Object.freeze({
  RESOLVED: "resolved",
  EXTERNAL: "external",
  UNRESOLVED: "unresolved",
  INVALID: "invalid",
});

const REFERENCE_TYPES = Object.freeze({
  SECTION: "bns_section",
  SUBSECTION: "bns_subsection",
  EXTERNAL_SECTION: "external_section",
  EXTERNAL_SUBSECTION: "external_subsection",
  UNRESOLVED: "unresolved_reference",
  INVALID: "invalid_reference",
});

const DEFAULT_ACT = Object.freeze({
  actId: "bns-2023",
  names: Object.freeze(["Bharatiya Nyaya Sanhita, 2023", "Bharatiya Nyaya Sanhita", "BNS"]),
});

const DEFAULT_MAX_RANGE = 1000;

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

const unique = (values) => [...new Set(values)];

const collapse = (value) => String(value ?? "").replace(/\s+/g, " ").trim();

const isNonEmptyString = (value) => typeof value === "string" && value.trim() !== "";

const normalizeName = (value) => collapse(value).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const SECTION_ID = /^\d+[A-Z]?$/i;
const SECTION_RANGE = /^(\d+[A-Z]?)\s+to\s+(\d+[A-Z]?)$/i;
const LIST_SPLIT = /\s*(?:,\s*(?:and|or)\s+|,|\s+and\s+|\s+or\s+)\s*/i;

const upperId = (value) => String(value).trim().toUpperCase();

// ---------------------------------------------------------------------------
// Section / subsection expressions
// ---------------------------------------------------------------------------

/**
 * Parses "9, 49, 50 and 52" / "64 to 70" / "3, 5 to 7".
 * Never throws and never drops anything silently: unusable parts are returned in `issues`.
 *
 * @returns {{ sections: string[], form: string, issues: {reason: string, text: string}[] }}
 */
function parseSectionExpression(expression, { maxRange = DEFAULT_MAX_RANGE } = {}) {
  const parts = collapse(expression).split(LIST_SPLIT).map((p) => p.trim()).filter(Boolean);
  const sections = [];
  const issues = [];
  let rangeParts = 0;

  for (const part of parts) {
    const range = SECTION_RANGE.exec(part);

    if (range) {
      rangeParts += 1;
      const [, from, to] = range;

      if (!/^\d+$/.test(from) || !/^\d+$/.test(to)) {
        issues.push({ reason: "non_numeric_range", text: part });
        continue;
      }

      const start = Number(from);
      const end = Number(to);

      if (end < start) {
        issues.push({ reason: "descending_range", text: part });
      } else if (end - start > maxRange) {
        issues.push({ reason: "range_too_large", text: part });
      } else {
        for (let n = start; n <= end; n += 1) sections.push(String(n));
      }
      continue;
    }

    if (SECTION_ID.test(part)) {
      sections.push(upperId(part));
      continue;
    }

    issues.push({ reason: "unrecognized_token", text: part });
  }

  let form = "single";
  if (parts.length > 1) form = rangeParts ? "mixed" : "list";
  else if (rangeParts) form = "range";

  return { sections: unique(sections), form, issues };
}

/** Backwards-compatible: just the expanded section numbers. */
function expandSectionExpression(expression, options) {
  return parseSectionExpression(expression, options).sections;
}

/** "(1), (2) and (3)" / "(1) or sub-section (3)" / "(1) to (3)" -> labels + issues. */
function parseSubsectionLabels(expression) {
  const tokens = collapse(expression).match(/\(\s*[^)]+?\s*\)|[A-Za-z-]+|,|\S/g) || [];
  const labels = [];
  const issues = [];
  let openRange = false;

  for (const token of tokens) {
    const label = /^\(\s*([^)]+?)\s*\)$/.exec(token);

    if (label) {
      const value = upperId(label[1]);

      if (openRange) {
        const from = labels.pop();
        openRange = false;

        if (/^\d+$/.test(from) && /^\d+$/.test(value) && Number(value) >= Number(from)) {
          for (let n = Number(from); n <= Number(value); n += 1) labels.push(String(n));
        } else {
          labels.push(from, value);
          issues.push({ reason: "unexpandable_subsection_range", text: `(${from}) to (${value})` });
        }
      } else {
        labels.push(value);
      }
    } else if (/^to$/i.test(token)) {
      openRange = labels.length > 0;
    } else if (!/^(?:and|or|,|sub-?sections?)$/i.test(token)) {
      issues.push({ reason: "unrecognized_token", text: token });
    }
  }

  if (!labels.length) issues.push({ reason: "no_subsection_label", text: collapse(expression) });

  return { subsections: unique(labels), issues };
}

// ---------------------------------------------------------------------------
// Act identification
// ---------------------------------------------------------------------------

function buildActContext(act = DEFAULT_ACT) {
  const names = (act.names || []).filter(Boolean).map(normalizeName);
  return { actId: act.actId || DEFAULT_ACT.actId, names: new Set(names) };
}

const SELF_REFERENCE = /^(?:this|the)\s+(?:sanhita|act|code)$/i;

/** Splits "General Clauses Act, 1897" into { actName, actYear }. */
function describeActName(raw) {
  const actName = collapse(raw).replace(/^the\s+/i, "").replace(/[.;]+$/, "");
  const year = /(?:,|\s+of)?\s*((?:1[6-9]|20)\d{2})$/.exec(actName);
  return { actName, actYear: year ? Number(year[1]) : null };
}

/** @returns {{ internal: true } | { internal: false, actName: string, actYear: number|null }} */
function classifyAct(rawActPart, actContext) {
  if (!isNonEmptyString(rawActPart)) return { internal: true };

  const cleaned = collapse(rawActPart).replace(/^the\s+/i, "");
  if (SELF_REFERENCE.test(cleaned) || actContext.names.has(normalizeName(cleaned))) {
    return { internal: true };
  }

  return { internal: false, ...describeActName(cleaned) };
}

// ---------------------------------------------------------------------------
// Resolution index (built from the canonical documents)
// ---------------------------------------------------------------------------

/**
 * Index of every section / subsection that really exists, keyed by Act.
 * Documents come from createLegalDocument(): { documentId, act, section, subsection, provisionType }.
 */
function buildReferenceIndex(documents = []) {
  const sections = new Map();
  const subsections = new Map();

  for (const doc of documents) {
    const actId = doc?.act?.actId;
    const sectionNumber = doc?.section?.number;
    if (!actId || sectionNumber == null) continue;

    const key = `${actId}:${upperId(sectionNumber)}`;
    const entry = sections.get(key) || { sectionDocumentId: null, anyDocumentId: doc.documentId };

    if (doc.provisionType === "section") entry.sectionDocumentId = doc.documentId;
    sections.set(key, entry);

    if (doc.provisionType === "subsection" && doc.subsection?.number != null) {
      subsections.set(`${key}:${upperId(doc.subsection.number)}`, doc.documentId);
    }
  }

  return { sections, subsections };
}

function resolveSection(index, actId, sectionNumber) {
  if (!index) return { status: RESOLUTION.UNRESOLVED, reason: "no_index_provided", targetDocumentId: null };

  const entry = index.sections.get(`${actId}:${sectionNumber}`);
  if (!entry) return { status: RESOLUTION.UNRESOLVED, reason: "section_not_found", targetDocumentId: null };

  return {
    status: RESOLUTION.RESOLVED,
    targetDocumentId: entry.sectionDocumentId || entry.anyDocumentId,
  };
}

function resolveSubsection(index, actId, sectionNumber, subsectionNumber) {
  const section = resolveSection(index, actId, sectionNumber);
  if (section.status !== RESOLUTION.RESOLVED) return { ...section, targetSectionDocumentId: null };

  const targetDocumentId = index.subsections.get(`${actId}:${sectionNumber}:${subsectionNumber}`);

  if (!targetDocumentId) {
    return {
      status: RESOLUTION.UNRESOLVED,
      reason: "subsection_not_found",
      targetDocumentId: null,
      targetSectionDocumentId: section.targetDocumentId,
    };
  }

  return {
    status: RESOLUTION.RESOLVED,
    targetDocumentId,
    targetSectionDocumentId: section.targetDocumentId,
  };
}

// ---------------------------------------------------------------------------
// Single reference -> edges
// ---------------------------------------------------------------------------

const SUBSECTION_REFERENCE = /^sub-?sections?\s+(.+?)\s+of\s+sections?\s+(\d+[A-Z]?)(?:\s+of\s+(.+))?$/i;
const SECTION_REFERENCE = /^sections?\s+(.+?)(?:\s+of\s+(.+))?$/i;

function problemEdge(type, status, text, reason, extra = {}) {
  return {
    type,
    originalText: text,
    resolutionStatus: status,
    reason,
    targetActId: null,
    targetDocumentId: null,
    ...extra,
  };
}

function externalEdge(type, text, act, fields) {
  return {
    type,
    ...fields,
    originalText: text,
    resolutionStatus: RESOLUTION.EXTERNAL,
    actName: act.actName,
    actYear: act.actYear,
    targetActId: null, // the external Act is not indexed (yet)
    targetDocumentId: null,
  };
}

function internalEdge(type, text, fields, resolution, actId) {
  const { status, reason, targetDocumentId, targetSectionDocumentId } = resolution;

  return {
    type,
    ...fields,
    originalText: text,
    resolutionStatus: status,
    ...(reason ? { reason } : {}),
    targetActId: actId,
    targetDocumentId,
    ...(targetSectionDocumentId !== undefined ? { targetSectionDocumentId } : {}),
  };
}

/**
 * Normalizes one reference string into zero or more edges.
 * (Empty / non-string input -> []. Everything else yields at least one record.)
 *
 * @param {string} reference
 * @param {object} [options]
 * @param {object} [options.index]  from buildReferenceIndex(documents); enables real resolution
 * @param {{actId: string, names: string[]}} [options.act]  the Act the reference was written in
 * @param {number} [options.maxRange]  largest "N to M" range to expand (default 1000)
 */
function normalizeCrossReference(reference, options = {}) {
  if (!isNonEmptyString(reference)) return [];

  const text = collapse(reference);
  const act = buildActContext(options.act);
  const { index = null, maxRange } = options;

  // ---- sub-section(s) (n) [and (m)] of section N [of the X Act] ------------------
  const sub = SUBSECTION_REFERENCE.exec(text);

  if (sub) {
    const [, labelExpression, sectionRaw, actPart] = sub;
    const sectionNumber = upperId(sectionRaw);
    const { subsections, issues } = parseSubsectionLabels(labelExpression);

    if (!subsections.length) {
      return [problemEdge(REFERENCE_TYPES.INVALID, RESOLUTION.INVALID, text, issues[0]?.reason || "invalid_subsection", { sectionNumber })];
    }

    const target = classifyAct(actPart, act);
    const referenceForm = subsections.length > 1 ? "list" : "single";
    const edges = subsections.map((subsectionNumber) => {
      const fields = { sectionNumber, subsectionNumber, referenceForm };

      return target.internal
        ? internalEdge(REFERENCE_TYPES.SUBSECTION, text, fields, resolveSubsection(index, act.actId, sectionNumber, subsectionNumber), act.actId)
        : externalEdge(REFERENCE_TYPES.EXTERNAL_SUBSECTION, text, target, fields);
    });

    for (const issue of issues) {
      edges.push(problemEdge(REFERENCE_TYPES.INVALID, RESOLUTION.INVALID, text, issue.reason, { sectionNumber, detail: issue.text }));
    }
    return edges;
  }

  // ---- section(s) N [, M and K | N to M] [of the X Act] ---------------------------
  const sec = SECTION_REFERENCE.exec(text);

  if (sec) {
    const [, expression, actPart] = sec;
    const { sections, form, issues } = parseSectionExpression(expression, { maxRange });

    if (sections.length || issues.length) {
      const target = classifyAct(actPart, act);
      const edges = sections.map((sectionNumber) => {
        const fields = { sectionNumber, referenceForm: form };

        return target.internal
          ? internalEdge(REFERENCE_TYPES.SECTION, text, fields, resolveSection(index, act.actId, sectionNumber), act.actId)
          : externalEdge(REFERENCE_TYPES.EXTERNAL_SECTION, text, target, fields);
      });

      for (const issue of issues) {
        edges.push(problemEdge(REFERENCE_TYPES.INVALID, RESOLUTION.INVALID, text, issue.reason, { referenceForm: form, detail: issue.text }));
      }
      return edges;
    }
  }

  // ---- anything else: keep it, flagged --------------------------------------------
  return [problemEdge(REFERENCE_TYPES.UNRESOLVED, RESOLUTION.UNRESOLVED, text, "unrecognized_format")];
}

// ---------------------------------------------------------------------------
// Documents -> edges / graph
// ---------------------------------------------------------------------------

/** Where in the source text the reference sits (whitespace-insensitive), or null. */
function locateReference(documentText, referenceText) {
  if (!isNonEmptyString(documentText)) return null;

  const pattern = new RegExp(escapeRegExp(collapse(referenceText)).replace(/ /g, "\\s+"), "i");
  const match = pattern.exec(documentText);

  return match ? { start: match.index, end: match.index + match[0].length } : null;
}

function actContextForDocument(document, options) {
  if (options.act) return options.act;

  const act = document?.act || {};
  const sameAsDefault = !act.actId || act.actId === DEFAULT_ACT.actId;

  return {
    actId: act.actId || DEFAULT_ACT.actId,
    names: [act.name, act.shortName, ...(sameAsDefault ? DEFAULT_ACT.names : [])].filter(Boolean),
  };
}

/**
 * Edges for one document (no sourceDocumentId; see normalizeCrossReferences for the graph form).
 * Each edge carries `sourceSpan` - the position of the reference inside document.text.
 */
function normalizeDocumentReferences(document, options = {}) {
  const references = Array.isArray(document?.crossReferences) ? document.crossReferences : [];
  const perDocument = { ...options, act: actContextForDocument(document, options) };

  return references.flatMap((reference) => {
    const sourceSpan = locateReference(document.text, reference);
    return normalizeCrossReference(reference, perDocument).map((edge) => ({ ...edge, sourceSpan }));
  });
}

function sourceFields(document) {
  return {
    sourceDocumentId: document.documentId,
    sourceProvisionType: document.provisionType ?? null,
    sourceSectionNumber: document.section?.number ?? null,
    sourceSubsectionNumber: document.subsection?.number ?? null,
  };
}

function edgeKey(edge) {
  return [
    edge.sourceDocumentId,
    edge.type,
    edge.resolutionStatus,
    edge.targetActId ?? edge.actName ?? "",
    edge.sectionNumber ?? "",
    edge.subsectionNumber ?? "",
    edge.type === REFERENCE_TYPES.UNRESOLVED || edge.type === REFERENCE_TYPES.INVALID ? edge.originalText : "",
    edge.detail ?? "",
  ].join("|");
}

/**
 * Builds the full graph.
 *
 * @returns {{
 *   edges: object[],          unique edges (one per source -> target)
 *   rawReferences: object[],  every reference string exactly as found, with its position
 *   problems: object[],       edges that are unresolved or invalid
 *   stats: object
 * }}
 */
function buildCrossReferenceGraph(documents, options = {}) {
  const list = Array.isArray(documents) ? documents : [];
  const index = options.index || buildReferenceIndex(list);
  const dedupe = options.dedupe !== false;

  const rawReferences = [];
  const edges = [];
  const byKey = new Map();

  for (const document of list) {
    const source = sourceFields(document);
    const references = Array.isArray(document?.crossReferences) ? document.crossReferences : [];

    for (const reference of references) {
      const sourceSpan = locateReference(document.text, reference);
      const found = normalizeCrossReference(reference, { ...options, index, act: actContextForDocument(document, options) });

      rawReferences.push({ ...source, originalText: reference, sourceSpan, edgeCount: found.length });

      for (const edge of found) {
        const full = {
          ...source,
          ...edge,
          isSelfReference: edge.targetDocumentId != null
            ? edge.targetDocumentId === document.documentId
            : edge.sectionNumber != null && edge.targetActId === document.act?.actId && upperId(edge.sectionNumber) === upperId(document.section?.number),
          sourceSpan,
        };

        if (!dedupe) {
          edges.push(full);
          continue;
        }

        const key = edgeKey(full);
        const existing = byKey.get(key);

        if (existing) {
          if (!existing.originalTexts.includes(full.originalText)) existing.originalTexts.push(full.originalText);
        } else {
          full.originalTexts = [full.originalText];
          byKey.set(key, full);
          edges.push(full);
        }
      }
    }
  }

  const problems = edges.filter((e) => e.resolutionStatus === RESOLUTION.UNRESOLVED || e.resolutionStatus === RESOLUTION.INVALID);
  const byStatus = {};
  const byType = {};

  for (const edge of edges) {
    byStatus[edge.resolutionStatus] = (byStatus[edge.resolutionStatus] || 0) + 1;
    byType[edge.type] = (byType[edge.type] || 0) + 1;
  }

  return {
    edges,
    rawReferences,
    problems,
    stats: {
      documents: list.length,
      rawReferences: rawReferences.length,
      edges: edges.length,
      problems: problems.length,
      byStatus,
      byType,
    },
  };
}

/** Backwards-compatible: the unique edges, each with its sourceDocumentId. */
function normalizeCrossReferences(documents, options = {}) {
  return buildCrossReferenceGraph(documents, options).edges;
}

module.exports = {
  RESOLUTION,
  REFERENCE_TYPES,
  expandSectionExpression,
  parseSectionExpression,
  parseSubsectionLabels,
  buildReferenceIndex,
  normalizeCrossReference,
  normalizeDocumentReferences,
  normalizeCrossReferences,
  buildCrossReferenceGraph,
};