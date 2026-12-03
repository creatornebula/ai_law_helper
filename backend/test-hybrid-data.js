const {
  addDocuments,
  getAllDocuments,
} = require("./src/rag/legalDocumentRepository");

const {
  initializeKeywordSearch,
  hybridSearch,
} = require("./src/rag/hybridRetrievalService");

const documents = [
  {
    documentId: "bns-2023-section-1",
    actName: "Bharatiya Nyaya Sanhita, 2023",
    sectionNumber: "1",
    title: "Short title, commencement and application",
    text: "This Act may be called the Bharatiya Nyaya Sanhita, 2023. It shall come into force on such date as the Central Government may appoint by notification in the Official Gazette.",
    sourceAuthority: "India Code",
    sourceUrl: "https://www.indiacode.nic.in/",
    verificationStatus: "verified",
  },

  {
    documentId: "bns-2023-section-2",
    actName: "Bharatiya Nyaya Sanhita, 2023",
    sectionNumber: "2",
    title: "Definitions",
    text: "In this Sanhita, unless the context otherwise requires, certain words and expressions have specified meanings.",
    sourceAuthority: "India Code",
    sourceUrl: "https://www.indiacode.nic.in/",
    verificationStatus: "verified",
  },

  {
    documentId: "bns-2023-section-3",
    actName: "Bharatiya Nyaya Sanhita, 2023",
    sectionNumber: "3",
    title: "General explanations",
    text: "Every definition of an offence and every penal provision shall be understood subject to the general explanations contained in this Sanhita.",
    sourceAuthority: "India Code",
    sourceUrl: "https://www.indiacode.nic.in/",
    verificationStatus: "verified",
  },
];

async function main() {
  try {
    addDocuments(documents);

    const allDocuments = getAllDocuments();

    console.log("Repository documents:", allDocuments.length);

    initializeKeywordSearch(allDocuments);

    console.log("BM25 initialized successfully.");

    const results = await hybridSearch(
      "When did the Bharatiya Nyaya Sanhita come into force?",
      5
    );

    console.log("\nHybrid results:", results.length);

    for (const result of results) {
      console.log("\n------------------------------");
      console.log("Document:", result.documentId);
      console.log("Semantic score:", result.semanticScore);
      console.log("Keyword score:", result.keywordScore);
      console.log("Hybrid score:", result.hybridScore);
    }

    console.log("\nHybrid retrieval test: SUCCESS");
  } catch (error) {
    console.error("Hybrid test failed:", error);
    process.exit(1);
  }
}

main();