const fs = require("fs");
const path = require("path");
const { PDFParse } = require("pdf-parse");
const { cleanPdfText } = require("./pdfTextCleaner");

async function main() {
  const pdfPath = path.join(
    __dirname,
    "../../../legal-data/raw/bns/source/bns-2023.pdf"
  );

  const buffer = fs.readFileSync(pdfPath);

  const parser = new PDFParse({
    data: buffer,
  });

  const result = await parser.getText();
const cleanedText = cleanPdfText(result.text);

console.log("PDF pages:", result.total);
console.log("Extracted characters:", result.text.length);
console.log("Cleaned characters:", cleanedText.length);

  const outputPath = path.join(
  __dirname,
  "../../../legal-data/raw/bns/source/bns-2023.txt"
);

fs.writeFileSync(
  outputPath,
  cleanedText,
  "utf8"
);

console.log("Text saved to:", outputPath);
console.log("\n--- FIRST 5000 CHARACTERS ---\n");
console.log(cleanedText.slice(0, 5000));

  await parser.destroy();
}

main().catch((error) => {
  console.error("PDF inspection failed:", error);
  process.exit(1);
});