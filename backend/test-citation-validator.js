"use strict";

const {
  validateCitations,
  validateCitationMetadata,
} = require("./src/services/citationValidator");

const assert = require("node:assert/strict");

const sources = [
  {
    documentId: "bns-2023-section-303-subsection-1",
    sectionNumber: "303",
    verificationStatus: "verified",
  },
  {
    documentId: "bns-2023-section-304",
    sectionNumber: "304",
    verificationStatus: "verified",
  },
];

const tests = [
  [
    "accepts citation metadata matching a verified source",
    () =>
      assert.equal(
        validateCitationMetadata(
          [
            {
              documentId: "bns-2023-section-303-subsection-1",
              sectionNumber: "303",
            },
          ],
          sources,
        ).valid,
        true,
      ),
  ],
  [
    "rejects citation metadata with an invented document ID",
    () =>
      assert.equal(
        validateCitationMetadata(
          [{ documentId: "invented-document", sectionNumber: "303" }],
          sources,
        ).valid,
        false,
      ),
  ],
  [
    "rejects citation metadata with the wrong section number",
    () =>
      assert.equal(
        validateCitationMetadata(
          [
            {
              documentId: "bns-2023-section-303-subsection-1",
              sectionNumber: "999",
            },
          ],
          sources,
        ).valid,
        false,
      ),
  ],
  [
    "rejects empty citation metadata",
    () => assert.equal(validateCitationMetadata([], sources).valid, false),
  ],
  [
    "rejects an unsupported subsection even when the section exists",
    () =>
      assert.equal(
        validateCitations("See Section 303(2).", sources).valid,
        false,
      ),
  ],
  [
    "accepts a supported section",
    () =>
      assert.equal(validateCitations("See Section 304.", sources).valid, true),
  ],
  [
    "accepts a supported subsection",
    () =>
      assert.equal(
        validateCitations("See Section 303(1).", sources).valid,
        true,
      ),
  ],
  [
    "rejects an unsupported section",
    () =>
      assert.equal(validateCitations("See Section 999.", sources).valid, false),
  ],
  [
    "rejects an unsupported subsection",
    () =>
      assert.equal(
        validateCitations("See Section 303(2).", sources).valid,
        false,
      ),
  ],
  [
    "rejects an answer without a citation",
    () =>
      assert.equal(
        validateCitations("The law prohibits this.", sources).valid,
        false,
      ),
  ],
  [
    "rejects an empty answer",
    () => assert.equal(validateCitations("", sources).valid, false),
  ],
];

let failed = 0;

for (const [name, run] of tests) {
  try {
    run();
    console.log(`PASS: ${name}`);
  } catch (error) {
    failed++;
    console.error(`FAIL: ${name}\n`, error);
  }
}

console.log(`\n${tests.length - failed}/${tests.length} tests passed.`);

if (failed > 0) process.exitCode = 1;
