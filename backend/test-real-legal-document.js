require("dotenv").config();

const {
  validateLegalDocument,
} = require("./src/rag/legalDocumentSchema");

const {
  chunkLegalDocument,
} = require("./src/rag/legalChunker");

const document = {
  documentId: "bns-2023-section-1",

  sourceType: "legislation",
  authorityLevel: 1,

  actName: "Bharatiya Nyaya Sanhita, 2023",

  chapterNumber: "I",
  chapterTitle: "PRELIMINARY",

  sectionNumber: "1",

  title: "Short title, commencement and application",

  text: `This Act may be called the Bharatiya Nyaya Sanhita, 2023. It shall come into force on such date as the Central Government may, by notification in the Official Gazette, appoint, and different dates may be appointed for different provisions of this Sanhita.`,

  jurisdiction: "India",
  language: "en",

  sourceAuthority: "India Code",

  sourceUrl:
    "https://www.indiacode.nic.in/handle/123456789/20062",

  effectiveFrom: "2024-07-01",

  verificationStatus: "verified",

  relatedSections: [],

  version: "2023-original",
};

try {
  validateLegalDocument(document);

  const chunks = chunkLegalDocument(document);

  console.log("Validation: SUCCESS");
  console.log("Chunks:", chunks.length);

  console.log("\nLegal chunk:");
  console.log(JSON.stringify(chunks[0], null, 2));
} catch (error) {
  console.error("Test failed:", error);
  process.exit(1);
}