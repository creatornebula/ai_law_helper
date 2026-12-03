"use strict";

/**
 * Legal synonym dictionary for BNS-aware query expansion.
 *
 * Design principles:
 *  - Keys are lowercase, trimmed trigger phrases (words or short phrases).
 *  - Values are arrays of statutory/legal terms found in BNS 2023 text.
 *  - Each entry expands ONE user expression to at most four alternatives.
 *  - Synonyms are retrieval hints, NOT legal conclusions.
 *    "stealing" → ["theft"] does NOT assert they are legally identical.
 *  - Avoid overly broad triggers that match common non-legal language.
 *  - Prefer phrases over single ambiguous words where the phrase is safer.
 *
 * To add new entries: append a new [trigger, [...synonyms]] pair below.
 * Keep the list sorted alphabetically by trigger for easy maintenance.
 */

/** @type {Array<[string, string[]]>} */
const SYNONYM_ENTRIES = [
  // ── Violence / hurt ───────────────────────────────────────────────────────
  ["assault",              ["hurt", "causing hurt", "criminal force"]],
  ["attacked",             ["assault", "causing hurt", "hurt"]],
  ["beat",                 ["hurt", "causing hurt"]],
  ["beating",              ["hurt", "causing hurt", "grievous hurt"]],
  ["beaten",               ["hurt", "causing hurt"]],
  ["battered",             ["grievous hurt", "causing hurt"]],
  ["bodily harm",          ["hurt", "grievous hurt", "causing hurt"]],
  ["bruised",              ["hurt", "causing hurt"]],
  ["fighting",             ["affray", "assault", "causing hurt"]],
  ["grievous bodily harm", ["grievous hurt"]],
  ["hit",                  ["hurt", "causing hurt"]],
  ["injured",              ["hurt", "causing hurt"]],
  ["injury",               ["hurt", "grievous hurt"]],
  ["physical harm",        ["hurt", "grievous hurt", "causing hurt"]],
  ["physically hurt",      ["causing hurt", "grievous hurt"]],
  ["punch",                ["hurt", "causing hurt"]],
  ["stabbed",              ["grievous hurt", "causing hurt"]],
  ["strangulation",        ["causing hurt", "grievous hurt"]],
  ["thrashing",            ["hurt", "causing hurt"]],
  ["violence",             ["hurt", "criminal force", "assault"]],
  ["violent",              ["hurt", "criminal force"]],
  ["wounded",              ["hurt", "grievous hurt"]],

  // ── Homicide / death ──────────────────────────────────────────────────────
  ["caused death",         ["culpable homicide", "murder", "causing death"]],
  ["died",                 ["death", "causing death", "culpable homicide"]],
  ["killed",               ["murder", "culpable homicide", "causing death"]],
  ["killing",              ["murder", "culpable homicide", "causing death"]],
  ["murder",               ["culpable homicide", "causing death"]],
  ["murdered",             ["culpable homicide", "murder", "causing death"]],
  ["poisoned",             ["causing death", "hurt", "culpable homicide"]],
  ["shoot",                ["hurt", "causing hurt", "causing death"]],
  ["shot",                 ["hurt", "causing death", "culpable homicide"]],
  ["slaughter",            ["culpable homicide", "murder", "causing death"]],
  ["someone died",         ["causing death", "culpable homicide", "death"]],

  // ── Theft / property offences ─────────────────────────────────────────────
  ["burglary",             ["theft", "house trespass", "lurking house trespass"]],
  ["loot",                 ["theft", "robbery", "dacoity"]],
  ["looting",              ["theft", "robbery", "dacoity"]],
  ["misappropriated",      ["criminal misappropriation", "dishonest misappropriation"]],
  ["misappropriation",     ["criminal misappropriation", "dishonest misappropriation"]],
  ["pickpocket",           ["theft", "snatching"]],
  ["pickpocketing",        ["theft", "snatching"]],
  ["robbed",               ["robbery", "theft", "snatching"]],
  ["robbery",              ["dacoity", "theft", "snatching"]],
  ["snatch",               ["snatching", "theft", "robbery"]],
  ["snatched",             ["snatching", "theft", "robbery"]],
  ["snatching",            ["theft", "robbery"]],
  ["steal",                ["theft", "dishonest taking"]],
  ["stole",                ["theft", "dishonest taking"]],
  ["stolen",               ["theft", "dishonest taking"]],
  ["stealing",             ["theft", "dishonest taking"]],

  // ── Cheating / fraud / deception ──────────────────────────────────────────
  ["cheat",                ["cheating", "deception", "dishonest inducement"]],
  ["cheated",              ["cheating", "deception", "dishonest inducement"]],
  ["cheating",             ["deception", "fraud", "dishonest inducement"]],
  ["con",                  ["cheating", "deception", "fraud"]],
  ["conned",               ["cheating", "deception"]],
  ["deceive",              ["cheating", "deception", "dishonest inducement"]],
  ["deceived",             ["cheating", "deception"]],
  ["deception",            ["cheating", "dishonest inducement", "fraud"]],
  ["defraud",              ["cheating", "fraud", "dishonest inducement"]],
  ["defrauded",            ["cheating", "fraud"]],
  ["duped",                ["cheating", "deception"]],
  ["fake",                 ["forgery", "cheating", "fraud"]],
  ["falsely",              ["cheating", "fraud", "dishonest inducement"]],
  ["forged",               ["forgery", "counterfeit"]],
  ["forgery",              ["counterfeit", "fraud"]],
  ["fraud",                ["cheating", "deception", "dishonest inducement"]],
  ["fraudulently",         ["cheating", "fraud", "dishonest"]],
  ["mislead",              ["cheating", "deception"]],
  ["misled",               ["cheating", "deception"]],
  ["scam",                 ["cheating", "fraud", "deception"]],
  ["scammed",              ["cheating", "fraud"]],
  ["trick",                ["cheating", "deception", "dishonest inducement"]],
  ["tricked",              ["cheating", "deception"]],
  ["tricking",             ["cheating", "deception", "dishonest inducement"]],

  // ── Threats / intimidation ────────────────────────────────────────────────
  ["blackmail",            ["extortion", "criminal intimidation"]],
  ["blackmailed",          ["extortion", "criminal intimidation"]],
  ["blackmailing",         ["extortion", "criminal intimidation"]],
  ["coerce",               ["criminal intimidation", "extortion"]],
  ["coerced",              ["criminal intimidation", "extortion"]],
  ["coercion",             ["criminal intimidation", "extortion"]],
  ["extort",               ["extortion", "criminal intimidation"]],
  ["extorted",             ["extortion", "criminal intimidation"]],
  ["extortion",            ["criminal intimidation"]],
  ["intimidate",           ["criminal intimidation", "threat"]],
  ["intimidated",          ["criminal intimidation"]],
  ["intimidation",         ["criminal intimidation", "threat"]],
  ["ransom",               ["extortion", "kidnapping"]],
  ["threatened",           ["criminal intimidation", "threat"]],
  ["threatening",          ["criminal intimidation", "threat"]],
  ["threaten",             ["criminal intimidation", "threat"]],
  ["threats",              ["criminal intimidation"]],

  // ── Sexual offences ───────────────────────────────────────────────────────
  ["molested",             ["assault on woman", "outraging modesty"]],
  ["molestation",          ["assault on woman", "outraging modesty"]],
  ["outraged modesty",     ["assault on woman", "outraging modesty"]],
  ["raped",                ["rape", "sexual assault"]],
  ["sexual abuse",         ["rape", "sexual assault", "outraging modesty"]],
  ["sexual assault",       ["rape", "outraging modesty", "assault on woman"]],
  ["sexual harassment",    ["assault on woman", "outraging modesty"]],

  // ── Kidnapping / abduction ────────────────────────────────────────────────
  ["abducted",             ["kidnapping", "abduction"]],
  ["abduction",            ["kidnapping"]],
  ["child trafficking",    ["kidnapping", "trafficking"]],
  ["forcibly taken",       ["kidnapping", "abduction"]],
  ["human trafficking",    ["trafficking", "kidnapping"]],
  ["kidnap",               ["kidnapping", "abduction"]],
  ["kidnapped",            ["kidnapping", "abduction"]],
  ["taken away",           ["kidnapping", "abduction"]],
  ["trafficking",          ["kidnapping", "human trafficking"]],

  // ── Criminal trespass / property ─────────────────────────────────────────
  ["break in",             ["house trespass", "lurking house trespass", "trespass"]],
  ["broke in",             ["house trespass", "lurking house trespass"]],
  ["breaking into",        ["house trespass", "lurking house trespass"]],
  ["trespass",             ["criminal trespass", "house trespass"]],
  ["trespassing",          ["criminal trespass", "house trespass"]],

  // ── Defamation / reputation ───────────────────────────────────────────────
  ["defame",               ["defamation", "libel", "slander"]],
  ["defamed",              ["defamation"]],
  ["insult",               ["defamation", "intentional insult"]],
  ["insulted",             ["defamation", "intentional insult"]],
  ["libel",                ["defamation"]],
  ["slander",              ["defamation"]],
  ["spread false rumours", ["defamation"]],

  // ── Public order / rioting ────────────────────────────────────────────────
  ["mob",                  ["unlawful assembly", "rioting"]],
  ["mob violence",         ["rioting", "unlawful assembly"]],
  ["protest turned violent", ["rioting", "unlawful assembly"]],
  ["riot",                 ["rioting", "unlawful assembly"]],
  ["rioted",               ["rioting", "unlawful assembly"]],
  ["rioting",              ["unlawful assembly"]],

  // ── Suicide / self-harm ───────────────────────────────────────────────────
  ["abetted suicide",      ["abetment of suicide", "suicide"]],
  ["attempt to kill oneself", ["attempt to commit suicide", "suicide"]],
  ["attempted suicide",    ["attempt to commit suicide", "abetment of suicide"]],
  ["forced to commit suicide", ["abetment of suicide"]],
  ["suicide",              ["abetment of suicide", "attempt to commit suicide"]],

  // ── Negligence / recklessness ─────────────────────────────────────────────
  ["accident",             ["negligence", "rash act", "causing hurt by act"]],
  ["careless",             ["negligence", "rash act"]],
  ["carelessness",         ["negligence", "rash act"]],
  ["drunk driving",        ["rash driving", "negligent act", "causing hurt"]],
  ["negligence",           ["rash act", "negligent act"]],
  ["negligent",            ["rash act", "negligence"]],
  ["rash",                 ["rash act", "negligence"]],
  ["reckless",             ["rash act", "negligence"]],
  ["recklessly",           ["rash act", "negligent"]],

  // ── Cruelty / domestic violence ───────────────────────────────────────────
  ["abuse",                ["cruelty", "hurt", "causing hurt"]],
  ["abused",               ["cruelty", "hurt"]],
  ["cruelty",              ["causing hurt", "grievous hurt"]],
  ["domestic violence",    ["cruelty", "hurt", "causing hurt"]],
  ["dowry harassment",     ["cruelty", "dowry death"]],
  ["harassed",             ["criminal intimidation", "cruelty"]],
  ["harassment",           ["cruelty", "criminal intimidation"]],
  ["husband cruelty",      ["cruelty by husband", "cruelty"]],
  ["matrimonial cruelty",  ["cruelty", "cruelty by husband"]],
  ["torture",              ["grievous hurt", "causing hurt", "cruelty"]],
  ["torturing",            ["causing hurt", "grievous hurt"]],

  // ── FIR / police / procedure (common user terms) ─────────────────────────
  ["arrested",             ["arrest", "apprehension"]],
  ["bail",                 ["bail", "recognizance"]],
  ["case filed",           ["complaint", "first information report"]],
  ["complaint",            ["first information report", "cognizance"]],
  ["custody",              ["arrest", "detention"]],
  ["fir",                  ["first information report", "complaint"]],
  ["filed a case",         ["complaint", "first information report"]],
  ["police complaint",     ["first information report", "complaint"]],
  ["report to police",     ["first information report", "complaint"]],

  // ── BNS / IPC transition helpers (users may use old IPC language) ─────────
  ["ipc 302",              ["murder", "culpable homicide", "causing death"]],
  ["ipc 304",              ["culpable homicide", "causing death"]],
  ["ipc 307",              ["attempt to murder", "causing hurt"]],
  ["ipc 376",              ["rape", "sexual assault"]],
  ["ipc 379",              ["theft", "dishonest taking"]],
  ["ipc 420",              ["cheating", "deception", "dishonest inducement"]],
  ["section 302 ipc",      ["murder", "culpable homicide"]],
  ["section 379 ipc",      ["theft"]],
  ["section 420 ipc",      ["cheating", "deception"]],
];

/**
 * Build a lookup map from the entries array.
 * Keys are lowercase-trimmed triggers; values are frozen synonym arrays.
 *
 * @type {Map<string, readonly string[]>}
 */
const SYNONYM_MAP = new Map(
  SYNONYM_ENTRIES.map(([trigger, synonyms]) => [
    trigger.toLowerCase().trim(),
    Object.freeze([...synonyms]),
  ]),
);

/**
 * Look up synonyms for a single phrase.
 *
 * @param {string} phrase - A word or phrase to look up (case-insensitive).
 * @returns {readonly string[]} Array of synonym strings, or empty array if none found.
 */
function getSynonyms(phrase) {
  if (!phrase || typeof phrase !== "string") return Object.freeze([]);
  return SYNONYM_MAP.get(phrase.toLowerCase().trim()) ?? Object.freeze([]);
}

/**
 * Return all entries in the synonym map.
 * Useful for iteration in the expander.
 *
 * @returns {Map<string, readonly string[]>}
 */
function getSynonymMap() {
  return SYNONYM_MAP;
}

module.exports = {
  getSynonyms,
  getSynonymMap,
  // Exposed for tests only.
  __entryCount: SYNONYM_ENTRIES.length,
};
