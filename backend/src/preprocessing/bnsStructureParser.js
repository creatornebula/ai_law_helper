#!/usr/bin/env node
/**
 * Extract the Bharatiya Nyaya Sanhita, 2023 (or any Indian Act laid out the same way)
 * into hierarchical JSON for a RAG pipeline.
 *
 *   Act
 *   └── Chapter
 *       └── Section
 *           ├── Subsection ── Clause ── Subclause
 *           ├── Explanation
 *           ├── Exception
 *           └── Illustration
 *
 * Usage
 *   node bns_parser.js bns-2023.pdf            # needs `pdftotext` (poppler) or `npm i pdf-parse`
 *   node bns_parser.js bns-2023.txt            # already-extracted text also works
 *   node bns_parser.js bns-2023.pdf -o out/    # choose output folder
 *
 * Outputs (in the output folder)
 *   bns.json            full hierarchy: Act > chapters > sections
 *   bns_sections.jsonl  one flat JSON object per section (chapter + group metadata included)
 *   validation.txt      sanity-check report
 *
 * No npm dependencies are required for .txt input or for PDFs when poppler's pdftotext is installed.
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

// --------------------------------------------------------------------------- //
// Regexes / constants
// --------------------------------------------------------------------------- //
const ROMAN = new Map(Object.entries({
  i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10,
  xi: 11, xii: 12, xiii: 13, xiv: 14, xv: 15, xvi: 16, xvii: 17, xviii: 18, xix: 19, xx: 20,
}));

const CHAP_RE = /^CHAPTER ([IVXL]+)$/;
const SEC_START = /^(\d{1,3})\s*\.\s*[—–\-]*\s*([A-Z“"(].*)$/;   // "255.—Public ..." also OK
const GROUP_RE = /^(Of|of) [A-Za-z ,\-]+$/;                      // "Of sexual offences"
const LABEL_RE = /^\(([A-Za-z0-9]{1,5})\)\s*(.*)$/;              // (1) (a) (iv)
const EXPL_RE = /^Explanations?(?:\s+(\d+))?\s*\.?\s*[—–\-]+\s*(.*)$/;
const EXC_RE = /^Exceptions?(?:\s+(\d+))?\s*\.?\s*[—–\-]+\s*(.*)$/;
const ILL_RE = /^Illustrations?\b\.?\s*(.*)$/;
const PROV_RE = /^Provided\b/;
const FOOT_RE = /^(\d)\.\s+\d{1,2}(?:st|nd|rd|th) day of /;
// flush-left text that follows a clause list ("...same woman,\nshall be punished with ...")
const TAIL_RE = /^(shall\b|and shall\b|under the circumstances|is said\b|are said\b|is liable\b|are liable\b|is guilty\b|are guilty\b)/;
const BREAK_RE = /^(\([A-Za-z0-9]{1,5}\)|Explanations?\b|Exceptions?\b|Illustrations?\b|Provided\b)/;

const isDigits = (s) => /^\d+$/.test(s);
const isLowerChar = (s) => /^[a-z]$/.test(s);
const isUpperChar = (s) => /^[A-Z]$/.test(s);
const startsLower = (s) => s.length > 0 && s[0] !== s[0].toUpperCase() && s[0] === s[0].toLowerCase();
const upperFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// --------------------------------------------------------------------------- //
// Input
// --------------------------------------------------------------------------- //
function pdfToText(file) {
  const r = spawnSync("pdftotext", ["-enc", "UTF-8", file, "-"], { encoding: "utf8", maxBuffer: 1 << 29 });
  if (!r.error && r.status === 0) return r.stdout;
  try {
    const pdfParse = require("pdf-parse");               // optional fallback: npm i pdf-parse
    return pdfParse(fs.readFileSync(file)).then((d) => d.text);
  } catch (_) {
    console.error("Need pdftotext (poppler) or `npm i pdf-parse` to read a PDF.");
    process.exit(1);
  }
}

function textToLines(txt) {
  if (typeof txt !== "string" || !txt.trim()) throw new Error("BNS text must be a non-empty string.");
  return txt.replace(/\x0c/g, "\n").replace(/\u00a0/g, " ")
    .split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
}

async function loadLines(file) {
  const txt = file.toLowerCase().endsWith(".pdf") ? await pdfToText(file) : fs.readFileSync(file, "utf8");
  return textToLines(txt);
}

/** Join wrapped lines; de-wraps 'sub-\nsection' -> 'sub-section'. breaks=true keeps a newline before (a)/(1)/Provided... */
function smartJoin(lines, breaks = false) {
  let out = "";
  for (let l of lines) {
    l = l.trim();
    if (!l) continue;
    if (!out) out = l;
    else if (breaks && BREAK_RE.test(l)) out += "\n" + l;
    else if (/[A-Za-z]-$/.test(out) && startsLower(l)) out += l;
    else out += " " + l;
  }
  return out;
}

/** Drop lines that are only a page number (must follow the running page sequence). */
function stripPageNumbers(lines) {
  const out = [];
  let expected = null;
  for (const l of lines) {
    if (/^\d{1,4}$/.test(l)) {
      const n = parseInt(l, 10);
      if ((expected === null && n <= 5) || (expected !== null && n >= expected && n <= expected + 2)) {
        expected = n + 1;
        continue;
      }
    }
    out.push(l);
  }
  return out;
}

function stripFootnotes(lines) {
  const out = [], notes = [];
  for (let i = 0; i < lines.length; i++) {
    const m = FOOT_RE.exec(lines[i]);
    if (m) {
      const buf = [lines[i]];
      while (!buf[buf.length - 1].endsWith(".") && i + 1 < lines.length) {
        i++;
        buf.push(lines[i]);
      }
      notes.push({ marker: m[1], text: smartJoin(buf) });
    } else out.push(lines[i]);
  }
  return [out, notes];
}

// --------------------------------------------------------------------------- //
// Section-body parser (subsections / clauses / explanations / illustrations)
// --------------------------------------------------------------------------- //
class SectionParser {
  constructor() {
    this.root = SectionParser.container(null);
    this.subs = []; this.expls = []; this.excs = []; this.groups = [];
    this.owner = this.root;       // object whose `clauses` list receives (a)/(i) markers
    this.curClause = null;
    this.mode = "lead";           // lead | sub | clause | proviso | closing | expl | exc | ill
    this.target = this.root;      // object whose `t` receives continuation lines
    this.anchor = null;           // last [kind, number]  (subsection | explanation | exception)
    this.curGroup = null; this.curIll = null;
    this.warnings = [];
  }

  static container(num) {
    return { number: num, t: [], clauses: [], closing: null, provisos: [] };
  }
  container() { return this.subs.length ? this.subs[this.subs.length - 1] : this.root; }

  prevEndsSentence() {
    const t = this.target.t;
    if (!t.length) return false;
    const s = t[t.length - 1].replace(/\s+$/, "");
    return [",", ";", ":", "—", "–", "."].some((c) => s.endsWith(c));
  }

  // -- feeding lines ----------------------------------------------------------
  feed(line) {
    let m = EXPL_RE.exec(line);
    if (m) return this.newExpl(m);
    m = EXC_RE.exec(line);
    if (m) return this.newExc(m);
    m = ILL_RE.exec(line);
    if (m) return this.newIllGroup(m);
    if (PROV_RE.test(line) && !["expl", "exc", "ill"].includes(this.mode)) return this.newBlock("provisos", line, "proviso");
    m = LABEL_RE.exec(line);
    if (m) {
      if (this.marker(m)) return;
      if (!["expl", "exc"].includes(this.mode)) this.warnings.push(line.slice(0, 70));
    } else if (this.mode === "clause" && TAIL_RE.test(line) && this.prevEndsSentence()) {
      return this.newBlock("closing", line, "closing");
    }
    this.target.t.push(line);
  }

  // -- structure creation -----------------------------------------------------
  newSub(num, rest) {
    const c = SectionParser.container(num);
    const m2 = rest ? LABEL_RE.exec(rest) : null;
    if (rest && !m2) c.t.push(rest);
    this.subs.push(c);
    this.owner = c; this.curClause = null; this.mode = "sub"; this.target = c;
    this.anchor = ["subsection", num];
    if (m2 && !this.clauseMarker(m2[1], m2[2])) c.t.push(rest);      // "(6) (a) The ..."
    return true;
  }

  newExpl(m) {
    const e = {
      number: m[1] || "", t: m[2] ? [m[2]] : [], nsubs: this.subs.length,
      sub: this.subs.length ? this.subs[this.subs.length - 1].number : null, parent: null,
    };
    if (this.anchor && this.anchor[0] === "exception") e.parent = this.anchor;   // Explanation closing an Exception
    else this.anchor = ["explanation", e.number];
    this.expls.push(e);
    this.mode = "expl"; this.target = e; this.curClause = null;
  }

  newExc(m) {
    const e = {
      number: m[1] || "", t: m[2] ? [m[2]] : [], nsubs: this.subs.length,
      sub: this.subs.length ? this.subs[this.subs.length - 1].number : null,
    };
    this.excs.push(e);
    this.anchor = ["exception", e.number];
    this.mode = "exc"; this.target = e; this.curClause = null;
  }

  newIllGroup(m) {
    const grp = { items: [], anchor: this.anchor, nsubs: this.subs.length };
    const it = { label: null, t: [] };
    grp.items.push(it);
    this.groups.push(grp);
    this.curGroup = grp; this.curIll = it;
    this.mode = "ill"; this.target = it; this.curClause = null;
    if (m[1]) this.feed(m[1]);
  }

  newBlock(kind, line, mode) {
    const c = this.container();
    let blk;
    if (kind === "closing") {
      if (c.closing === null) c.closing = { t: [], clauses: [], isBlock: true };
      blk = c.closing;
      blk.t.push(line);
    } else {
      blk = { t: [line], clauses: [], isBlock: true };
      c.provisos.push(blk);
    }
    this.owner = blk; this.curClause = null; this.mode = mode; this.target = blk;
  }

  // -- (x) markers ------------------------------------------------------------
  marker(m) {
    const tok = m[1], rest = m[2];
    if (this.mode === "ill") {
      if (isDigits(tok) && this.subs.length && parseInt(tok, 10) === this.subs.length + 1) return this.newSub(tok, rest);
      if (this.illLabelOk(tok)) return this.addIll(tok, rest);
      if (isDigits(tok) && parseInt(tok, 10) === this.subs.length + 1) return this.newSub(tok, rest);
      return false;
    }
    if (isDigits(tok)) {
      const cur = this.curClause;
      if (cur !== null && !this.subs.length && this.mode === "clause") {
        const sc = cur.subclauses;
        if (SectionParser.nextOk(sc, tok) === "num" || (!sc.length && tok === "1")) return this.addClause(sc, tok, rest, "num", true);
      }
      return parseInt(tok, 10) === this.subs.length + 1 ? this.newSub(tok, rest) : false;
    }
    if (["expl", "exc"].includes(this.mode)) return false;       // (a)(b) inside an Explanation stay inline
    return this.clauseMarker(tok, rest);
  }

  illLabelOk(tok) {
    const labelled = this.curGroup.items.filter((i) => i.label).map((i) => i.label);
    if (!labelled.length) return tok === "a" || tok === "1";
    const last = labelled[labelled.length - 1];
    const exp = /^[A-Za-z]$/.test(last) ? String.fromCharCode(last.charCodeAt(0) + 1) : String(parseInt(last, 10) + 1);
    return tok === exp;
  }

  addIll(tok, rest) {
    let it = this.curIll;
    if (!(it && !it.label && !it.t.length)) {
      it = { label: null, t: [] };
      this.curGroup.items.push(it);
    }
    it.label = tok;
    if (rest) it.t.push(rest);
    this.curIll = it; this.target = it; this.mode = "ill";
    return true;
  }

  /** Is `tok` the next label of list `lst`? Returns the list kind or null. */
  static nextOk(lst, tok) {
    if (!lst.length) {
      if (tok === "a") return "letter";
      if (tok === "i") return "roman";
      if (tok === "A") return "upper";
      return null;
    }
    const last = lst[lst.length - 1];
    switch (last.kind) {
      case "letter":
        return isLowerChar(tok) && tok.charCodeAt(0) === last.number.charCodeAt(0) + 1 ? "letter" : null;
      case "upper":
        return isUpperChar(tok) && tok.charCodeAt(0) === last.number.charCodeAt(0) + 1 ? "upper" : null;
      case "num":
        return isDigits(tok) && parseInt(tok, 10) === parseInt(last.number, 10) + 1 ? "num" : null;
      default: {
        const rv = ROMAN.get(tok), lv = ROMAN.get(last.number);
        return rv && lv && rv === lv + 1 ? "roman" : null;
      }
    }
  }

  clauseMarker(tok, rest) {
    const owner = this.owner, cur = this.curClause;
    const lst = owner.clauses;
    if (cur && cur.subclauses.length) {                         // next sibling inside a sub-list?
      const k = SectionParser.nextOk(cur.subclauses, tok);
      if (k) return this.addClause(cur.subclauses, tok, rest, k, true);
    }
    const k = SectionParser.nextOk(lst, tok);                   // next top-level clause?
    if (k) return this.addClause(lst, tok, rest, k, false);
    if (cur && !cur.subclauses.length && ["a", "i", "A"].includes(tok)) {   // first sub-clause of current clause
      return this.addClause(cur.subclauses, tok, rest, { a: "letter", i: "roman", A: "upper" }[tok], true);
    }
    return false;
  }

  addClause(lst, tok, rest, kind, nested) {
    const it = { number: tok, t: rest ? [rest] : [], subclauses: [], kind };
    lst.push(it);
    if (!nested) this.curClause = it;
    this.target = it; this.mode = "clause";
    return true;
  }

  // -- output -----------------------------------------------------------------
  clauseOut(it) {
    const d = { number: it.number, text: smartJoin(it.t) };
    if (it.subclauses.length) d.subclauses = it.subclauses.map((x) => this.clauseOut(x));
    return d;
  }

  blockOut(b) {
    const d = { text: smartJoin(b.t) };
    if (b.clauses.length) d.clauses = b.clauses.map((x) => this.clauseOut(x));
    return d;
  }

  contOut(c, withNumber = true) {
    const d = {};
    if (withNumber) d.number = c.number;
    d.text = smartJoin(c.t);
    d.clauses = c.clauses.map((x) => this.clauseOut(x));
    if (c.closing) d.closing = this.blockOut(c.closing);
    if (c.provisos.length) d.provisos = c.provisos.map((x) => this.blockOut(x));
    return d;
  }

  applies(anchor, nsubsAt) {
    if (!anchor) return null;
    const [kind, num] = anchor;
    if (kind === "subsection") return this.subs.length > nsubsAt ? `subsection:${num}` : null;
    return num ? `${kind}:${num}` : kind;
  }

  result() {
    const out = this.contOut(this.root, false);
    out.subsections = this.subs.map((c) => this.contOut(c));

    const side = (e, withParent) => {
      let ap;
      if (withParent && e.parent) ap = this.applies(e.parent, 0);
      else if (e.sub !== null && this.subs.length > e.nsubs) ap = `subsection:${e.sub}`;
      else ap = null;
      return { number: e.number, text: smartJoin(e.t, true), appliesTo: ap };
    };

    out.explanations = this.expls.map((e) => side(e, true));
    out.exceptions = this.excs.map((e) => side(e, false));
    const ills = [];
    for (const g of this.groups) {
      for (const it of g.items) {
        const t = smartJoin(it.t, true);
        if (t) ills.push({ label: it.label, text: t, appliesTo: this.applies(g.anchor, g.nsubs) });
      }
    }
    out.illustrations = ills;
    return out;
  }
}

// --------------------------------------------------------------------------- //
// Whole-document segmentation
// --------------------------------------------------------------------------- //
/** Section heading may wrap over lines; the title ends at the first em/en dash. */
function splitHeader(first, raw) {
  let text = first, used = 0;
  while (!/[—–]/.test(text) && used < raw.length && used < 4) {
    text = smartJoin([text, raw[used]]);
    used++;
  }
  const m = /\s*[—–]+\s*/.exec(text);
  if (!m) return [text.replace(/^[ .]+|[ .]+$/g, ""), "", raw.slice(used), false];
  const title = text.slice(0, m.index).trim().replace(/\.+$/, "").trim();
  return [title, text.slice(m.index + m[0].length), raw.slice(used), true];
}

function segment(lines) {
  const start = lines.findIndex((l) => l.startsWith("BE it enacted"));
  if (start < 0) throw new Error('"BE it enacted" not found - is this the BNS text?');
  let end = lines.findIndex((l, i) => i > start && l.startsWith("STATEMENT OF OBJECTS"));
  if (end < 0) end = lines.length;
  const body = lines.slice(start + 1, end);

  const chapters = [];
  let ch = null, sec = null, group = null, expected = 1, i = 0;
  while (i < body.length) {
    const l = body[i];
    const m = CHAP_RE.exec(l);
    if (m && (ch === null || ROMAN.get(m[1].toLowerCase()) === ch.chapterNumeric + 1)) {
      i++;
      const title = [];
      while (i < body.length && body[i] === body[i].toUpperCase() && /[A-Z]/.test(body[i]) && !/^\d/.test(body[i])) {
        title.push(body[i]);
        i++;
      }
      ch = { chapterNumber: m[1], chapterNumeric: ROMAN.get(m[1].toLowerCase()), title: smartJoin(title), sections: [] };
      chapters.push(ch);
      group = null; sec = null;
      continue;
    }
    const sm = SEC_START.exec(l);
    let n;
    if (sm && parseInt(sm[1], 10) === expected && ch !== null) {
      sec = { num: expected, first: sm[2], raw: [], chapter: ch, group };
      ch.sections.push(sec);
      expected++;
    } else if (ch !== null && GROUP_RE.test(l) && i + 1 < body.length
      && (n = SEC_START.exec(body[i + 1])) && parseInt(n[1], 10) === expected) {
      group = upperFirst(l);
    } else if (sec !== null) {
      sec.raw.push(l);
    }
    i++;
  }
  return chapters;
}

function buildSection(rawSec, footnotes) {
  const [title, first, rest, ok] = splitHeader(rawSec.first, rawSec.raw);
  let bodyLines = (first ? [first] : []).concat(rest);
  let notes = [];
  if (rawSec.num === 1) {                       // footnote marker glued to the word: "date1as"
    bodyLines = bodyLines.map((l) => l.replace("date1as", "date as"));
    notes = footnotes.map((n) => ({ marker: n.marker, text: n.text, refersTo: "1(2)" }));
  }
  const p = new SectionParser();
  for (const l of bodyLines) p.feed(l);
  const res = p.result();
  const body = smartJoin(bodyLines, true);
  const intro = res.text;
  delete res.text;
  const sec = { sectionNumber: String(rawSec.num), title, text: body, intro, ...res };
  if (notes.length) sec.footnotes = notes;
  sec.group = rawSec.group;
  return [sec, p.warnings, ok];
}

function extract(lines) {
  lines = stripPageNumbers(lines);
  let footnotes;
  [lines, footnotes] = stripFootnotes(lines);

  const head = lines.slice(0, 60).join("\n");
  const an = /ACT NO\.? ?(\d+) OF (\d{4})/.exec(head);
  const ao = /\[As on the ([^\]]+)\]/.exec(lines.slice(0, 10).join("\n"));
  const meta = {
    act: "The Bharatiya Nyaya Sanhita, 2023",
    actNumber: an ? an[0].replace("ACT NO. ", "").replace("ACT NO ", "") : null,
    asOn: ao ? ao[1] : null,
  };

  const chapters = segment(lines);
  const report = [], warnings = {}, flat = [], outChapters = [];
  for (const ch of chapters) {
    const secs = [];
    for (const rs of ch.sections) {
      const [sec, w, ok] = buildSection(rs, footnotes);
      if (w.length) warnings[sec.sectionNumber] = w;
      if (!ok) report.push(`WARN section ${sec.sectionNumber}: no dash found in heading`);
      secs.push(sec);
      flat.push({ chapter: { number: ch.chapterNumber, title: ch.title }, ...sec });
    }
    outChapters.push({ chapterNumber: ch.chapterNumber, title: ch.title, sections: secs });
  }
  return { doc: { ...meta, chapters: outChapters }, flat, lines, warnings, report };
}

// --------------------------------------------------------------------------- //
// Validation
// --------------------------------------------------------------------------- //
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const sum = (arr, f) => arr.reduce((a, x) => a + f(x), 0);

function validate({ doc, flat, lines, warnings, report }) {
  const out = [...report];
  const nums = flat.map((s) => parseInt(s.sectionNumber, 10));
  const consecutive = nums.every((n, i) => n === i + 1);
  out.push(`chapters: ${doc.chapters.length}   sections: ${flat.length}   range: ${nums[0]}..${nums[nums.length - 1]}   consecutive: ${consecutive}`);
  out.push(
    `sections with subsections: ${flat.filter((s) => s.subsections.length).length}, ` +
    `with section-level clauses: ${flat.filter((s) => s.clauses.length).length}, ` +
    `explanations: ${sum(flat, (s) => s.explanations.length)}, ` +
    `exceptions: ${sum(flat, (s) => s.exceptions.length)}, ` +
    `illustrations: ${sum(flat, (s) => s.illustrations.length)}`);
  const empty = flat.filter((s) => !s.text.trim()).map((s) => s.sectionNumber);
  out.push(`sections with no body text: ${empty.length ? empty.join(", ") : "none"}`);

  // compare body titles with the Arrangement-of-Sections table
  const t0 = lines.findIndex((l) => l.startsWith("ARRANGEMENT OF SECTIONS"));
  const t1 = t0 < 0 ? -1 : lines.findIndex((l, i) => i > t0 && l.startsWith("BE it enacted"));
  if (t0 >= 0 && t1 >= 0) {
    const toc = {};
    let cur = null, exp = 1;
    for (const l of lines.slice(t0, t1)) {
      const m = SEC_START.exec(l);
      if (m && parseInt(m[1], 10) === exp) { cur = exp; toc[cur] = [m[2]]; exp++; }
      else if (cur) toc[cur].push(l);
    }
    const bad = flat.filter((s) => !norm((toc[parseInt(s.sectionNumber, 10)] || []).join(" ")).startsWith(norm(s.title))).map((s) => s.sectionNumber);
    out.push(`titles that differ from the table of contents: ${bad.length ? bad.join(", ") : "none"}`);
  } else out.push("(table of contents not found - title cross-check skipped)");

  const wk = Object.keys(warnings);
  if (wk.length) {
    out.push("\n'(x)' lines that were NOT treated as structure (kept as plain text) - review:");
    for (const k of wk) for (const w of warnings[k]) out.push(`  s.${k}: ${w}`);
  } else out.push("no unplaced (x) markers");
  return out.join("\n");
}

// --------------------------------------------------------------------------- //
// Public API
// --------------------------------------------------------------------------- //
/** Flat list of sections, each carrying its chapter:  [{ chapter:{number,title}, sectionNumber, title, text, ... }] */
function parseBnsText(text) {
  return extract(textToLines(text)).flat;
}

/** Full hierarchy:  { act, actNumber, asOn, chapters: [{ chapterNumber, title, sections: [...] }] } */
function parseBnsTree(text) {
  return extract(textToLines(text)).doc;
}

// --------------------------------------------------------------------------- //
// CLI
// --------------------------------------------------------------------------- //
async function main() {
  const args = process.argv.slice(2);
  let input = null, outDir = "output";
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "-o" || args[i] === "--out") outDir = args[++i];
    else if (!input) input = args[i];
  }
  if (!input) {
    console.error("Usage: node bns_parser.js <bns.pdf|bns.txt> [-o outdir]");
    process.exit(1);
  }
  const r = extract(await loadLines(input));
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "bns.json"), JSON.stringify(r.doc, null, 2), "utf8");
  fs.writeFileSync(path.join(outDir, "bns_sections.jsonl"), r.flat.map((s) => JSON.stringify(s)).join("\n") + "\n", "utf8");
  const rep = validate(r);
  fs.writeFileSync(path.join(outDir, "validation.txt"), rep, "utf8");
  console.log(rep);
  console.log(`\nWrote ${path.join(outDir, "bns.json")}, ${path.join(outDir, "bns_sections.jsonl")}`);
}

module.exports = { parseBnsText, parseBnsTree, validate: (text) => validate(extract(textToLines(text))) };

if (require.main === module) main().catch((e) => { console.error(e.message); process.exit(1); });