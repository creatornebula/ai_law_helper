const {
  generateContentHash,
} = require("./contentHash");

const text =
  "This Act may be called the Bharatiya Nyaya Sanhita, 2023.";

const hash1 = generateContentHash(text);
const hash2 = generateContentHash(text);

console.log("Hash 1:", hash1);
console.log("Hash 2:", hash2);

if (hash1 !== hash2) {
  throw new Error("Hash consistency test failed.");
}

const changedText =
  "This Act may be called the Bharatiya Nyaya Sanhita, 2023. Changed.";

const hash3 = generateContentHash(changedText);

if (hash1 === hash3) {
  throw new Error("Hash change detection test failed.");
}

console.log("Hash consistency: SUCCESS");
console.log("Hash change detection: SUCCESS");