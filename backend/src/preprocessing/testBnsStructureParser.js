const fs = require("fs");
const path = require("path");

const {
  parseBnsText,
} = require("./bnsStructureParser");

const textPath = path.join(
  __dirname,
  "../../../legal-data/raw/bns/source/bns-2023.txt"
);

const text = fs.readFileSync(
  textPath,
  "utf8"
);

const sections = parseBnsText(text);

console.log("Total parsed sections:", sections.length);

console.log("\n--- SECTION 1 ---");
console.log(
  JSON.stringify(sections[0], null, 2)
);

console.log("\n--- SECTION 2 ---");
console.log(
  JSON.stringify(sections[1], null, 2)
);