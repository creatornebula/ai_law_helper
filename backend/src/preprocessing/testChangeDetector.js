const {
  detectContentChange,
} = require("./changeDetector");

const oldDocument = {
  text: "This Act may be called the Bharatiya Nyaya Sanhita, 2023.",
};

const unchangedDocument = {
  text: "This Act may be called the Bharatiya Nyaya Sanhita, 2023.",
};

const changedDocument = {
  text: "This Act may be called the Bharatiya Nyaya Sanhita, 2023. This is a changed version.",
};

const unchangedResult = detectContentChange(
  oldDocument,
  unchangedDocument
);

const changedResult = detectContentChange(
  oldDocument,
  changedDocument
);

console.log(
  "Unchanged detection:",
  unchangedResult.changed === false
    ? "SUCCESS"
    : "FAILED"
);

console.log(
  "Changed detection:",
  changedResult.changed === true
    ? "SUCCESS"
    : "FAILED"
);

console.log("\nChanged document result:");
console.log(JSON.stringify(changedResult, null, 2));