const {
  addDocuments,
  getDocument,
  getAllDocuments,
  getDocumentCount,
} = require("./src/rag/legalDocumentRepository");

const documents = [
  {
    documentId: "bns-2023-section-1",
    actName: "Bharatiya Nyaya Sanhita, 2023",
    sectionNumber: "1",
    title: "Short title, commencement and application",
    text: "Test legal provision.",
    verificationStatus: "verified",
  },
  {
    documentId: "bns-2023-section-2",
    actName: "Bharatiya Nyaya Sanhita, 2023",
    sectionNumber: "2",
    title: "Definitions",
    text: "Test definitions provision.",
    verificationStatus: "verified",
  },
];

try {
  addDocuments(documents);

  console.log("Documents stored:", getDocumentCount());

  console.log("\nDocument 1:");
  console.log(getDocument("bns-2023-section-1"));

  console.log("\nAll documents:", getAllDocuments().length);

  console.log("\nRepository test: SUCCESS");
} catch (error) {
  console.error("Repository test failed:", error);
  process.exit(1);
}