const {
  initializeBM25,
  searchBM25,
} = require("./src/rag/bm25Service");

const documents = [
  {
    documentId: "bns-2023-section-1",
    actName: "Bharatiya Nyaya Sanhita, 2023",
    sectionNumber: "1",
    title: "Short title, commencement and application",
    text: "This Act may be called the Bharatiya Nyaya Sanhita, 2023. It shall come into force on such date as the Central Government may appoint by notification in the Official Gazette.",
  },

  {
    documentId: "bns-2023-section-2",
    actName: "Bharatiya Nyaya Sanhita, 2023",
    sectionNumber: "2",
    title: "Definitions",
    text: "In this Sanhita, unless the context otherwise requires, certain words and expressions have specified meanings.",
  },

  {
    documentId: "bns-2023-section-3",
    actName: "Bharatiya Nyaya Sanhita, 2023",
    sectionNumber: "3",
    title: "General explanations",
    text: "Every definition of an offence and every penal provision shall be understood subject to the general explanations contained in this Sanhita.",
  },
];

try {
  initializeBM25(documents);

  const query = "Bharatiya Nyaya Sanhita commencement";

  console.log("Query:", query);

  const results = searchBM25(query, 5);

  console.log("\nBM25 results:", results.length);

  for (const result of results) {
    console.log("\n------------------------------");
    console.log("Document:", result.documentId);
    console.log("Score:", result.score);
    console.log("Act:", result.document.actName);
    console.log("Section:", result.document.sectionNumber);
    console.log("Title:", result.document.title);
  }
} catch (error) {
  console.error("BM25 test failed:", error);
  process.exit(1);
}