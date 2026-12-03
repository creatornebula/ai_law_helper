const {
  createLegalDocument,
} = require("./legalSchema");

const document = createLegalDocument({
  documentId: "bns-2023-section-1",

  act: {
    actId: "bns-2023",
    name: "Bharatiya Nyaya Sanhita, 2023",
    shortName: "BNS",
    year: 2023,
    jurisdiction: "India",
  },

  chapter: {
    number: "I",
    title: "PRELIMINARY",
  },

  section: {
    number: "1",
    title: "Short title, commencement and application",
  },

  provisionType: "section",

  text:
    "This Act may be called the Bharatiya Nyaya Sanhita, 2023.",

  definitions: [],

  crossReferences: [],

  source: {
    authority: "India Code",
    url:
      "https://www.indiacode.nic.in/handle/123456789/20062",
    verificationStatus: "verified",
  },

  version: {
    versionId: "bns-2023-section-1-v1",
    effectiveFrom: "2024-07-01",
    effectiveTo: null,
    // contentHash intentionally omitted.
    // The schema should generate it automatically.
    status: "original",
    amendmentId: null,
  },
});

console.log("Schema validation: SUCCESS");
console.log(
  JSON.stringify(document, null, 2)
);