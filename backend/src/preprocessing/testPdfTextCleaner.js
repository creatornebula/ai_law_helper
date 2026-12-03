const {
  cleanPdfText,
} = require("./pdfTextCleaner");

const input = `
2. Definitions. â€“â€“ In this Sanhita, unless the context otherwise requires,â€“â€“

-- 16 of 112 --

(1) â€œactâ€ denotes as well a series of acts as a single act;
`;

const output = cleanPdfText(input);

console.log(output);