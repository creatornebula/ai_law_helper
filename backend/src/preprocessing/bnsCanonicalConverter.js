"use strict";

const { createLegalDocument } = require("./legalSchema");

// ---------------------------------------------------------------------------
// Constants (frozen so no document can mutate the shared metadata)
// ---------------------------------------------------------------------------

const BNS_ACT = Object.freeze({
  actId: "bns-2023",
  name: "The Bharatiya Nyaya Sanhita, 2023",
  shortName: "BNS",
  year: 2023,
  jurisdiction: "India",
});

const BNS_SOURCE = Object.freeze({
  authority: "India Code",
  url: "https://www.indiacode.nic.in/handle/123456789/20062",
  verificationStatus: "verified",
});

const BNS_VERSION = Object.freeze({
  versionId: "v1",
  effectiveFrom: "2024-07-01",
  effectiveTo: null,
  status: "original",
  amendmentId: null,
});

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

const isNonEmptyString = (value) => typeof value === "string" && value.trim() !== "";

const collapse = (value) =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";

const slug = (value) =>
  String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Parsers have used plain strings ("text") and objects ({ number, text }); accept both. */
function toProvision(item) {
  if (typeof item === "string") return { text: item };
  return item && typeof item === "object" ? item : { text: "" };
}

/** Clause labels were `letter` in one parser version and `number` in another. */
function normalizeClause(clause) {
  const raw = toProvision(clause);
  const normalized = {
    ...raw,
    number: raw.number ?? raw.letter ?? raw.label ?? null,
    text: typeof raw.text === "string" ? raw.text.trim() : "",
  };

  if (Array.isArray(raw.subclauses) && raw.subclauses.length > 0) {
    normalized.subclauses = raw.subclauses.map(normalizeClause);
  }

  return normalized;
}

const normalizeClauses = (clauses) =>
  Array.isArray(clauses) ? clauses.map(normalizeClause) : [];

// ---------------------------------------------------------------------------
// Text resolution
//
// A provision's legal substance may live in several places:
//   text        - the lead-in            "In every case of an offence—"
//   clauses     - (a), (b), ... with nested subclauses (i), (ii), ...
//   closing     - flush-left text after a clause list ("shall be punished ...")
//   provisos    - "Provided that ..." blocks
// Section 8(6) is the extreme case: text is empty and everything is in clauses.
// ---------------------------------------------------------------------------

function renderClauses(clauses, depth, lines, context) {
  for (const clause of clauses) {
    const label = clause.number != null && clause.number !== "" ? `(${clause.number}) ` : "";
    const body = clause.text;

    // Some parsers already inline clause text in the parent text; don't repeat it.
    if (body && !context.haystack.includes(collapse(body))) {
      lines.push(`${"  ".repeat(depth)}${label}${body}`);
      context.haystack += ` ${collapse(body)}`;
    } else if (!body && label) {
      lines.push(`${"  ".repeat(depth)}${label.trim()}`);
    }

    if (clause.subclauses) renderClauses(clause.subclauses, depth + 1, lines, context);
  }
}

function renderBlock(block, lines, context) {
  const item = toProvision(block);
  const text = typeof item.text === "string" ? item.text.trim() : "";

  if (text && !context.haystack.includes(collapse(text))) {
    lines.push(text);
    context.haystack += ` ${collapse(text)}`;
  }

  renderClauses(normalizeClauses(item.clauses), 1, lines, context);
}

/**
 * Full legal text of a section/subsection-like node.
 * Returns "" only if the node truly has no content anywhere.
 */
function resolveText(node) {
  if (typeof node === "string") return node.trim();
  if (!node || typeof node !== "object") return "";

  const lines = [];
  const base = typeof node.text === "string" ? node.text.trim() : "";
  const context = { haystack: collapse(base) };

  if (base) lines.push(base);

  renderClauses(normalizeClauses(node.clauses), 0, lines, context);

  if (node.closing) renderBlock(node.closing, lines, context);

  if (Array.isArray(node.provisos)) {
    for (const proviso of node.provisos) renderBlock(proviso, lines, context);
  }

  return lines.join("\n").trim();
}

// ---------------------------------------------------------------------------
// Cross references
// ---------------------------------------------------------------------------

const NUMBER = String.raw`\d+[A-Z]?`;
const LABEL = String.raw`\(\s*\d+[A-Z]?\s*\)`;
const JOINER = String.raw`(?:,\s*(?:and|or)\s+|,\s*|\s+and\s+|\s+or\s+|\s+to\s+)`;
const NUMBER_LIST = String.raw`${NUMBER}(?:${JOINER}${NUMBER})*`;
const SUB_WORD = String.raw`(?:[Ss]ub-?sections?\s*)?`;
const LABEL_LIST = String.raw`${LABEL}(?:${JOINER}${SUB_WORD}${LABEL})*`;

// "... of the General Clauses Act, 1897", "... of the Bharatiya Nagarik Suraksha Sanhita, 2023",
// "... of the Transgender Persons (Protection of Rights) Act, 2019".
// Case-sensitive on purpose: "of this Sanhita" / "of the Act" are references to the BNS itself.
const ACT_WORD = String.raw`(?:[A-Z][A-Za-z.&'’-]*|\([A-Za-z ,]+\)|of|and|for|on)`;
const EXTERNAL_ACT =
  String.raw`(?:\s+of\s+(?:the\s+)?[A-Z][A-Za-z.&'’-]*(?:\s+${ACT_WORD})*?\s+(?:Sanhita|Adhiniyam|Act|Code)(?:,\s*\d{4})?)?`;

function crossReferencePatterns() {
  // Fresh regex objects per call: /g regexes keep lastIndex state.
  return [
    // sub-section (1) of section 122 | sub-sections (1), (2) and (3) of section 5 [of the X Act, 2000]
    new RegExp(String.raw`\b[Ss]ub-?sections?\s*${LABEL_LIST}\s+of\s+[Ss]ection\s+${NUMBER}${EXTERNAL_ACT}`, "g"),
    // section 5 | sections 127, 222 and 230 | sections 64 to 70 [of the X Act, 2000]
    new RegExp(String.raw`\b[Ss]ections?\s+${NUMBER_LIST}${EXTERNAL_ACT}`, "g"),
  ];
}

/**
 * Returns the cross-references found in `text` as readable strings, e.g.
 *   "sections 127, 222, 230 and 231", "sub-section (1) of section 122",
 *   "section 474 of the Bharatiya Nagarik Suraksha Sanhita, 2023".
 * (Plain "section N" is also reported for each sub-section reference, as before.)
 */
function extractCrossReferences(text) {
  if (!isNonEmptyString(text)) return [];

  const references = [];
  const seen = new Set();

  for (const pattern of crossReferencePatterns()) {
    for (const match of text.matchAll(pattern)) {
      const value = collapse(match[0]);
      const key = value.toLowerCase();

      if (!seen.has(key)) {
        seen.add(key);
        references.push(value);
      }
    }
  }

  // Keep "section N" for sub-section references so existing consumers still see it.
  for (const ref of [...references]) {
    const inner = /\bof\s+([Ss]ection\s+\d+[A-Z]?)$/.exec(ref);
    if (inner && !seen.has(inner[1].toLowerCase())) {
      seen.add(inner[1].toLowerCase());
      references.push(inner[1]);
    }
  }

  return references;
}

// ---------------------------------------------------------------------------
// Document building
// ---------------------------------------------------------------------------

function assertSection(section) {
  if (!section || typeof section !== "object" || section.sectionNumber == null) {
    throw new TypeError("convertBnsSection: `section` with a sectionNumber is required.");
  }
}

function resolveChapter(section, chapter) {
  const source = chapter || section.chapter || {};
  return {
    number: source.number ?? source.chapterNumber ?? null,
    title: source.title ?? source.chapterTitle ?? null,
  };
}

/** Builds documents for one section, tracking ids so none collide. */
class SectionConverter {
  constructor(section, chapter, options = {}) {
    assertSection(section);

    this.section = section;
    this.chapter = resolveChapter(section, chapter);
    this.strict = options.strict === true;
    this.onWarning = typeof options.onWarning === "function" ? options.onWarning : () => {};
    this.usedIds = new Set();
    this.documents = [];
    this.prefix = `${BNS_ACT.actId}-section-${section.sectionNumber}`;
  }

  warn(message, details) {
    this.onWarning({ sectionNumber: this.section.sectionNumber, message, ...details });
  }

  uniqueId(base, hint) {
    let id = base;

    if (this.usedIds.has(id) && hint) id = `${base}-${slug(hint)}`;

    for (let n = 2; this.usedIds.has(id); n++) id = `${base}-${n}`;

    this.usedIds.add(id);
    return id;
  }

  data(text) {
    return {
      act: { ...BNS_ACT },
      chapter: { number: this.chapter.number, title: this.chapter.title },
      section: { number: this.section.sectionNumber, title: this.section.title },
      text,
      definitions: [],
      crossReferences: extractCrossReferences(text),
      source: { ...BNS_SOURCE },
      version: { ...BNS_VERSION },
    };
  }

  add(baseId, hint, provisionType, text, extra = {}) {
    if (!isNonEmptyString(text)) {
      const message = `Skipped empty ${provisionType} (${baseId}).`;
      if (this.strict) throw new Error(message);
      this.warn(message, { provisionType, documentId: baseId });
      return;
    }

    const documentId = this.uniqueId(baseId, hint);

    try {
      this.documents.push(
        createLegalDocument({
          documentId,
          ...this.data(text),
          ...extra,
          provisionType,
        })
      );
    } catch (error) {
      error.message = `Failed to create ${documentId}: ${error.message}`;
      throw error;
    }
  }

  sectionDocument() {
    const text = isNonEmptyString(this.section.text)
      ? this.section.text.trim()
      : resolveText(this.section);

    // A section that only exists as subsections is covered by those documents.
    if (!text) return;

    this.add(this.prefix, null, "section", text);
  }

  subsectionDocuments() {
    (this.section.subsections || []).forEach((subsection, index) => {
      const number = subsection.number ?? index + 1;

      this.add(
        `${this.prefix}-subsection-${number}`,
        number,
        "subsection",
        resolveText(subsection),
        {
          subsection: {
            number,
            clauses: normalizeClauses(subsection.clauses),
          },
        }
      );
    });
  }

  simpleDocuments(items, kind) {
    (items || []).forEach((item, index) => {
      const provision = toProvision(item);
      const label = provision.number || provision.label || index + 1;

      this.add(
        `${this.prefix}-${kind}-${label}`,
        provision.appliesTo || index + 1,
        kind,
        resolveText(provision)
      );
    });
  }

  illustrationDocuments() {
    (this.section.illustrations || []).forEach((item, index) => {
      this.add(
        `${this.prefix}-illustration-${index + 1}`,
        null,
        "illustration",
        resolveText(toProvision(item))
      );
    });
  }

  convert() {
    this.sectionDocument();
    this.subsectionDocuments();
    this.simpleDocuments(this.section.explanations, "explanation");
    this.simpleDocuments(this.section.exceptions, "exception");
    this.illustrationDocuments();
    return this.documents;
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Converts one parsed BNS section into canonical legal documents.
 *
 * @param {object} section  parsed section (sectionNumber, title, text, subsections, ...)
 * @param {object} [chapter] { number, title }; defaults to `section.chapter`
 * @param {object} [options]
 * @param {boolean} [options.strict=false]  throw on an empty provision instead of skipping it
 * @param {(warning: object) => void} [options.onWarning]  called for every skipped provision
 */
function convertBnsSection(section, chapter, options) {
  return new SectionConverter(section, chapter, options).convert();
}

/** Converts many sections; returns { documents, warnings }. */
function convertBnsSections(sections, options = {}) {
  const warnings = [];
  const documents = [];
  const onWarning = (warning) => {
    warnings.push(warning);
    if (typeof options.onWarning === "function") options.onWarning(warning);
  };

  for (const section of sections) {
    documents.push(...convertBnsSection(section, undefined, { ...options, onWarning }));
  }

  return { documents, warnings };
}

module.exports = {
  convertBnsSection,
  convertBnsSections,
  extractCrossReferences,
  resolveText,
};