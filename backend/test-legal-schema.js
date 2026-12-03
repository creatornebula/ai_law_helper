const {
  validateLegalDocument,
} = require("./src/rag/legalDocumentSchema");

const {
  chunkLegalDocument,
} = require("./src/rag/legalChunker");

const document = {
  documentId: "test-bnss-173",

  sourceType: "legislation",
  authorityLevel: 1,

  actName: "Bharatiya Nagarik Suraksha Sanhita, 2023",

  chapterNumber: "XIII",
  chapterTitle: "Information to the Police and Their Powers to Investigate",

  sectionNumber: "173",

  title: "Information in cognizable cases",

  text:
    "This is a test legal provision. It is not an authoritative legal text.",

  jurisdiction: "India",
  language: "en",

  sourceAuthority: "India Code",

  sourceUrl:
    "https://www.indiacode.nic.in/",

  effectiveFrom: "2024-07-01",

  verificationStatus: "test-only",

  relatedSections: [],
};

try {
  validateLegalDocument(document);

  const chunks = chunkLegalDocument(document);

  console.log("Legal document validation: SUCCESS");
  console.log("Chunks created:", chunks.length);
  console.log("\nFirst chunk:");
  console.log(JSON.stringify(chunks[0], null, 2));
} catch (error) {
  console.error("Test failed:", error);
  process.exit(1);
}