"use strict";

const { initializeLegalData, getCanonicalDocuments } = require("../src/rag/legalDataRuntime");

initializeLegalData();
const docs = getCanonicalDocuments();

// Build section index: section.number -> docs
const sectionIndex = {};
for (const doc of docs) {
  const sec = doc.section?.number;
  if (!sec) continue;
  if (!sectionIndex[sec]) sectionIndex[sec] = [];
  sectionIndex[sec].push(doc);
}

const sections = Object.keys(sectionIndex).sort((a, b) => Number(a) - Number(b));
console.log("Total canonical docs:", docs.length);
console.log("Unique sections:", sections.length);

// Sections we plan to label in the 56-query set
const toCheck = [
  "1","74","75","101","103","109","110","111","115","117",
  "122","126","127","152","199","302","303","305","308","309",
  "310","314","316","317","318","319","331","335","351","356","358"
];

console.log("\n=== Section Existence Check ===");
toCheck.forEach(s => {
  const found = sectionIndex[s] || [];
  const title = found[0]?.section?.title || "NOT FOUND";
  const chapter = found[0]?.chapter?.title || "";
  console.log(`Section ${s.padEnd(5)} | ${found.length} doc(s) | ${title} | ${chapter}`);
});

// All sections 74-160
console.log("\n=== All sections 74-160 in corpus ===");
sections.filter(s => Number(s) >= 74 && Number(s) <= 160).forEach(s => {
  const found = sectionIndex[s];
  console.log(`  ${s.padEnd(5)}: ${found[0]?.section?.title || "N/A"} (${found.length} docs) | ${found[0]?.chapter?.title}`);
});

// All sections 300-360
console.log("\n=== All sections 300-360 in corpus ===");
sections.filter(s => Number(s) >= 300 && Number(s) <= 360).forEach(s => {
  const found = sectionIndex[s];
  console.log(`  ${s.padEnd(5)}: ${found[0]?.section?.title || "N/A"} (${found.length} docs) | ${found[0]?.chapter?.title}`);
});
