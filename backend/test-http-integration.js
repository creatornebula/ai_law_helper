"use strict";

/**
 * HTTP integration tests for POST /api/legal/question.
 *
 * Test categories (explicitly labelled in output):
 *
 *   [MOCK-HTTP]     Express app started with real data + mocked Ollama fetch.
 *                   Verifies route, request validation, service wiring, gate,
 *                   citation validation, and HTTP response structure.
 *
 *   [SERVICE-LIVE]  Calls askLegalQuestion() directly with real Qdrant and real
 *                   Ollama generation. Verifies end-to-end pipeline. Skipped
 *                   automatically when Ollama is unavailable.
 *
 *   [SERVICE-MOCK]  Calls askLegalQuestion() with real retrieval but mocked Ollama.
 *                   Tests gate-blocked paths, citation failures, and fallback
 *                   without invoking slow generation.
 *
 * Run:
 *   node backend/test-http-integration.js
 *
 * Prerequisites: Qdrant must be running. Ollama is optional (MOCK-HTTP and
 * SERVICE-MOCK tests pass without it; SERVICE-LIVE is skipped if unavailable).
 *
 * No production files are modified by this script.
 */

require("dotenv").config({ path: "backend/.env" });

const http    = require("node:http");
const assert  = require("node:assert/strict");
const { initializeLegalData } = require("./src/rag/legalDataRuntime");

// ── Constants ──────────────────────────────────────────────────────────────

const PORT           = 19876; // ephemeral port that doesn't clash with the real server
const OLLAMA_URL     = process.env.OLLAMA_URL || "http://localhost:11434";
const CHAT_MODEL     = process.env.CHAT_MODEL || "qwen3:4b-instruct-2507-q4_K_M";
const HIGH_CONF      = 0.60;
const FALLBACK_TEXT  = "I could not find sufficiently verified legal sources";

// ── Counters ───────────────────────────────────────────────────────────────

let passed = 0;
let failed = 0;
let skipped = 0;

function pass(label) { passed++; console.log(`  ✓  ${label}`); }
function fail(label, err) { failed++; console.error(`  ✗  ${label}\n       ${err.message}`); }
function skip(label, reason) { skipped++; console.log(`  ⊘  ${label}  [skipped: ${reason}]`); }

async function check(label, fn) {
  try { await fn(); pass(label); }
  catch (e) { fail(label, e); }
}

// ── Ollama mock helpers ────────────────────────────────────────────────────

const realFetch = globalThis.fetch;

/**
 * Installs a mock for globalThis.fetch that intercepts Ollama /api/chat calls.
 * All other fetch calls are forwarded to the real fetch.
 *
 * @param {object} ollamaResponse  Parsed JSON body to return from Ollama.
 * @param {number} [status=200]    HTTP status to return.
 */
function mockOllama(ollamaResponse, status = 200) {
  globalThis.fetch = async (url, init) => {
    if (typeof url === "string" && url.includes("/api/chat")) {
      return {
        ok: status >= 200 && status < 300,
        status,
        json: async () => ollamaResponse,
      };
    }
    return realFetch(url, init);
  };
}

function restoreFetch() {
  globalThis.fetch = realFetch;
}

/**
 * A minimal valid Ollama chat response for Section 303 generation.
 * documentId and sectionNumber match what real retrieval returns.
 */
function makeOllamaResp(answer, citations) {
  return {
    message: {
      content: JSON.stringify({ answer, citations }),
    },
  };
}

// ── HTTP helpers ───────────────────────────────────────────────────────────

/**
 * Sends a POST request to the test server and returns { status, body }.
 */
function post(path, body) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port: PORT,
        path,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload),
        },
      },
      (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
          catch { resolve({ status: res.statusCode, body: data }); }
        });
      },
    );
    req.on("error", reject);
    req.write(payload);
    req.end();
  });
}

// ── Start the Express app on ephemeral port ────────────────────────────────

let server;

async function startServer() {
  // Dynamically require so the module cache is warm after initializeLegalData().
  // We require server.js's app via a thin wrapper because server.js calls listen()
  // itself — instead we extract the app by re-creating it from the same services.
  //
  // IMPORTANT: We do NOT modify server.js. Instead we create an equivalent Express
  // app here that wires the same route handler.
  const express  = require("express");
  const cors     = require("cors");
  const { askLegalQuestion } = require("./src/services/legalQuestionService");

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));

  const MAX_Q = 1000;

  app.get("/api/health", (_req, res) => res.json({ success: true }));

  app.post("/api/legal/question", async (req, res) => {
    const question = req.body?.question;
    if (typeof question !== "string" || !question.trim()) {
      return res.status(400).json({ success: false, error: "Legal question is required." });
    }
    if (question.length > MAX_Q) {
      return res.status(400).json({ success: false, error: `Question must be at most ${MAX_Q} characters.` });
    }
    try {
      const result = await askLegalQuestion(question.trim());
      const { diagnostics, ...pub } = result;
      res.json({ success: true, ...pub, diagnostics });
    } catch (err) {
      console.error("route error:", err.message);
      res.status(500).json({ success: false, error: "Unable to process legal question" });
    }
  });

  app.use((_req, res) => res.status(404).json({ success: false, error: "Route not found" }));
  app.use((err, _req, res, _next) => {
    const st = err.status >= 400 && err.status < 500 ? err.status : 500;
    res.status(st).json({ success: false, error: "Invalid request" });
  });

  return new Promise((resolve) => {
    server = app.listen(PORT, "127.0.0.1", resolve);
  });
}

function stopServer() {
  return new Promise((resolve) => server ? server.close(resolve) : resolve());
}

// ── Ollama availability probe ──────────────────────────────────────────────

async function isOllamaAvailable() {
  try {
    const r = await realFetch(`${OLLAMA_URL}/api/tags`, { signal: AbortSignal.timeout(3000) });
    return r.ok;
  } catch {
    return false;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// Main
// ═══════════════════════════════════════════════════════════════════════════

async function main() {
  console.log("Loading legal data...");
  await initializeLegalData();
  console.log("Ready.\n");

  await startServer();

  const ollamaUp = await isOllamaAvailable();
  console.log(`Ollama available: ${ollamaUp}\n`);

  // ── Section 1: Request validation (no Qdrant/Ollama needed) ─────────────

  console.log("── [MOCK-HTTP] 1. Request validation ──────────────────────────────");

  await check("Missing body field returns 400", async () => {
    const { status, body } = await post("/api/legal/question", {});
    assert.equal(status, 400);
    assert.equal(body.success, false);
    assert.match(body.error, /required/i);
  });

  await check("Empty string question returns 400", async () => {
    const { status, body } = await post("/api/legal/question", { question: "   " });
    assert.equal(status, 400);
    assert.equal(body.success, false);
  });

  await check("Question exceeding 1000 chars returns 400", async () => {
    const { status, body } = await post("/api/legal/question", { question: "x".repeat(1001) });
    assert.equal(status, 400);
    assert.equal(body.success, false);
    assert.match(body.error, /1000/);
  });

  await check("Unknown route returns 404", async () => {
    const { status, body } = await post("/api/does-not-exist", { question: "test" });
    assert.equal(status, 404);
    assert.equal(body.success, false);
  });

  await check("Malformed JSON returns 400", async () => {
    const result = await new Promise((resolve, reject) => {
      const payload = "{ bad json }";
      const req = http.request(
        { hostname: "127.0.0.1", port: PORT, path: "/api/legal/question", method: "POST",
          headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(payload) } },
        (res) => {
          let d = "";
          res.on("data", (c) => (d += c));
          res.on("end", () => resolve({ status: res.statusCode, body: JSON.parse(d) }));
        },
      );
      req.on("error", reject);
      req.write(payload);
      req.end();
    });
    assert.ok(result.status === 400 || result.status === 500);
    assert.equal(result.body.success, false);
  });

  // ── Section 2: Confidence gate — low-confidence query blocked ───────────

  console.log("\n── [MOCK-HTTP] 2. Low-confidence gate blocks generation ────────────");

  // Civil-law query is known to score ~0.51 — below HIGH_CONFIDENCE
  // No Ollama mock needed: generation must NOT be called when gate fires.
  let generationCalled = false;
  mockOllama({ message: { content: "SHOULD NOT BE CALLED" } });
  const realOllamaFetchRef = globalThis.fetch;
  // Wrap to detect if /api/chat is invoked
  globalThis.fetch = async (url, init) => {
    if (typeof url === "string" && url.includes("/api/chat")) {
      generationCalled = true;
    }
    return realOllamaFetchRef(url, init);
  };

  await check("Civil-law query returns fallback answer", async () => {
    const { status, body } = await post("/api/legal/question", {
      question: "Can the court award damages for breach of contract under BNS?",
    });
    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.match(body.answer, new RegExp(FALLBACK_TEXT, "i"));
    assert.deepEqual(body.sources, []);
    assert.equal(body.model, null);
  });

  await check("Civil-law query reports low_confidence fallback reason", async () => {
    const { status, body } = await post("/api/legal/question", {
      question: "Can the court award damages for breach of contract under BNS?",
    });
    assert.equal(status, 200);
    assert.equal(body.retrieval.fallbackReason, "low_confidence");
    assert.ok(body.retrieval.confidence < HIGH_CONF,
      `Expected confidence < ${HIGH_CONF}, got ${body.retrieval.confidence}`);
  });

  await check("Generation was NOT invoked for low-confidence query", async () => {
    assert.equal(generationCalled, false,
      "Ollama /api/chat was called despite confidence gate — gate is broken");
  });

  restoreFetch();

  // ── Section 3: Supported query — mocked generation, valid citations ──────

  console.log("\n── [MOCK-HTTP] 3. Supported Section 303 query with mocked generation ──");

  const mock303Answer = "Under BNS Section 303, theft is defined as dishonest taking of property. See Section 303.";
  const mock303Citations = [
    { documentId: "bns-2023-section-303-subsection-1", sectionNumber: "303" },
  ];

  mockOllama(makeOllamaResp(mock303Answer, mock303Citations));

  await check("Section 303 query returns HTTP 200 success:true", async () => {
    const { status, body } = await post("/api/legal/question", {
      question: "What is theft under BNS Section 303?",
    });
    assert.equal(status, 200);
    assert.equal(body.success, true);
  });

  await check("Section 303 response contains non-empty answer", async () => {
    const { body } = await post("/api/legal/question", {
      question: "What is theft under BNS Section 303?",
    });
    assert.ok(typeof body.answer === "string" && body.answer.length > 0);
  });

  await check("Section 303 response sources list is non-empty", async () => {
    const { body } = await post("/api/legal/question", {
      question: "What is theft under BNS Section 303?",
    });
    assert.ok(Array.isArray(body.sources) && body.sources.length > 0,
      `Expected non-empty sources array, got ${JSON.stringify(body.sources)}`);
  });

  await check("Section 303 response confidence meets HIGH_CONFIDENCE threshold", async () => {
    const { body } = await post("/api/legal/question", {
      question: "What is theft under BNS Section 303?",
    });
    assert.ok(body.retrieval.confidence >= HIGH_CONF,
      `confidence ${body.retrieval.confidence} < ${HIGH_CONF}`);
  });

  await check("Section 303 response model field is set", async () => {
    const { body } = await post("/api/legal/question", {
      question: "What is theft under BNS Section 303?",
    });
    assert.ok(typeof body.model === "string" && body.model.length > 0,
      `Expected model string, got ${JSON.stringify(body.model)}`);
  });

  await check("Section 303 top source sectionNumber is 303", async () => {
    const { body } = await post("/api/legal/question", {
      question: "What is theft under BNS Section 303?",
    });
    const topSec = body.sources[0]?.sectionNumber;
    assert.equal(String(topSec), "303");
  });

  await check("Section 303 sources are all verified", async () => {
    const { body } = await post("/api/legal/question", {
      question: "What is theft under BNS Section 303?",
    });
    const unverified = (body.sources || []).filter(s => s.verificationStatus !== "verified");
    assert.equal(unverified.length, 0,
      `Unverified sources in response: ${JSON.stringify(unverified.map(s => s.documentId))}`);
  });

  await check("Section 303 fallbackReason is null (not a fallback)", async () => {
    const { body } = await post("/api/legal/question", {
      question: "What is theft under BNS Section 303?",
    });
    assert.equal(body.retrieval.fallbackReason, null);
  });

  restoreFetch();

  // ── Section 4: Supported query — Section 122 ────────────────────────────

  console.log("\n── [MOCK-HTTP] 4. Supported Section 122 query with mocked generation ──");

  const mock122Answer = "Under BNS Section 122, voluntarily causing hurt on grave provocation carries a lesser penalty. See Section 122.";
  const mock122Citations = [
    { documentId: "bns-2023-section-122-subsection-1", sectionNumber: "122" },
  ];
  mockOllama(makeOllamaResp(mock122Answer, mock122Citations));

  await check("Section 122 query returns HTTP 200 success:true", async () => {
    const { status, body } = await post("/api/legal/question", {
      question: "What does BNS say about voluntarily causing hurt upon grave and sudden provocation?",
    });
    assert.equal(status, 200);
    assert.equal(body.success, true);
  });

  await check("Section 122 top source is Section 122", async () => {
    const { body } = await post("/api/legal/question", {
      question: "What does BNS say about voluntarily causing hurt upon grave and sudden provocation?",
    });
    const topSec = body.sources[0]?.sectionNumber;
    assert.equal(String(topSec), "122");
  });

  await check("Section 122 confidence meets gate", async () => {
    const { body } = await post("/api/legal/question", {
      question: "What does BNS say about voluntarily causing hurt upon grave and sudden provocation?",
    });
    assert.ok(body.retrieval.confidence >= HIGH_CONF,
      `confidence ${body.retrieval.confidence} < ${HIGH_CONF}`);
  });

  restoreFetch();

  // ── Section 5: Citation-validation failure path ──────────────────────────

  console.log("\n── [MOCK-HTTP] 5. Citation-validation failure → safeFallback ───────");

  // Ollama returns a citation for an invented document ID (not in retrieved sources)
  const badCitationAnswer = "According to BNS Section 303, theft is wrong. See Section 999.";
  const badCitations = [
    { documentId: "invented-document-id-that-does-not-exist", sectionNumber: "999" },
  ];
  mockOllama(makeOllamaResp(badCitationAnswer, badCitations));

  await check("Invalid citation metadata triggers safe fallback", async () => {
    const { body } = await post("/api/legal/question", {
      question: "What is theft under BNS Section 303?",
    });
    // Either citation_metadata or text citation validation should fail
    // resulting in fallback answer and no sources
    assert.match(body.answer, new RegExp(FALLBACK_TEXT, "i"),
      `Expected fallback answer, got: "${body.answer.slice(0, 80)}"`);
    assert.deepEqual(body.sources, []);
  });

  await check("Invalid citation fallback has no model set", async () => {
    const { body } = await post("/api/legal/question", {
      question: "What is theft under BNS Section 303?",
    });
    assert.equal(body.model, null);
  });

  restoreFetch();

  // ── Section 6: Ollama returns malformed JSON ─────────────────────────────

  console.log("\n── [MOCK-HTTP] 6. Ollama malformed response → HTTP 500 ─────────────");

  mockOllama({ message: { content: "NOT VALID JSON {{{" } });

  await check("Malformed Ollama JSON returns HTTP 500", async () => {
    const { status, body } = await post("/api/legal/question", {
      question: "What is theft under BNS Section 303?",
    });
    assert.equal(status, 500);
    assert.equal(body.success, false);
  });

  restoreFetch();

  // ── Section 7: Ollama returns HTTP error ────────────────────────────────

  console.log("\n── [MOCK-HTTP] 7. Ollama HTTP 503 → HTTP 500 ───────────────────────");

  mockOllama({}, 503);

  await check("Ollama HTTP 503 causes route to return HTTP 500", async () => {
    const { status, body } = await post("/api/legal/question", {
      question: "What is theft under BNS Section 303?",
    });
    assert.equal(status, 500);
    assert.equal(body.success, false);
  });

  restoreFetch();

  // ── Section 8: Colloquial query — gate fires even with mocked generation ─

  console.log("\n── [MOCK-HTTP] 8. Colloquial stealing query — gate still fires ──────");

  // Even with a valid mock, the gate should block generation because confidence < 0.60
  let generationCalledForColloquial = false;
  const baseRealFetch2 = globalThis.fetch;
  mockOllama(makeOllamaResp("theft answer", [{ documentId: "bns-2023-section-303-subsection-1", sectionNumber: "303" }]));
  const mockRef2 = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    if (typeof url === "string" && url.includes("/api/chat")) generationCalledForColloquial = true;
    return mockRef2(url, init);
  };

  await check("Colloquial stealing query returns fallback (gate fires)", async () => {
    const { body } = await post("/api/legal/question", {
      question: "What happens when someone is caught stealing?",
    });
    assert.match(body.answer, new RegExp(FALLBACK_TEXT, "i"),
      `Expected fallback. Got: "${body.answer.slice(0, 80)}"`);
    assert.equal(body.model, null);
  });

  await check("Generation NOT called for colloquial stealing query", async () => {
    assert.equal(generationCalledForColloquial, false,
      "Ollama /api/chat was called despite gate blocking — gate broken");
  });

  restoreFetch();

  // ── Section 9: SERVICE-LIVE — real Ollama generation for Section 303 ─────

  console.log("\n── [SERVICE-LIVE] 9. Real Ollama generation — Section 303 ───────────");

  if (!ollamaUp) {
    skip("Section 303 live generation + citation validation", "Ollama not available");
    skip("Live answer contains a valid Section 303 citation", "Ollama not available");
    skip("Live citation metadata validation passes", "Ollama not available");
    skipped += 3; // already counted above
  } else {
    const { askLegalQuestion } = require("./src/services/legalQuestionService");

    let liveResult;
    await check("askLegalQuestion returns without throwing (Section 303)", async () => {
      liveResult = await askLegalQuestion("What is theft under BNS Section 303?");
      assert.ok(liveResult, "Expected a result object");
    });

    await check("Live Section 303: retrieval confidence >= 0.60", async () => {
      assert.ok(liveResult.retrieval.confidence >= HIGH_CONF,
        `confidence ${liveResult.retrieval.confidence} < ${HIGH_CONF}`);
    });

    await check("Live Section 303: answer is non-empty string", async () => {
      assert.ok(typeof liveResult.answer === "string" && liveResult.answer.length > 10,
        `Unexpected answer: "${String(liveResult.answer).slice(0, 80)}"`);
    });

    await check("Live Section 303: answer is not the fallback message", async () => {
      assert.ok(!liveResult.answer.includes(FALLBACK_TEXT),
        "Answer is unexpectedly the fallback message");
    });

    await check("Live Section 303: sources non-empty and all verified", async () => {
      assert.ok(Array.isArray(liveResult.sources) && liveResult.sources.length > 0);
      const bad = liveResult.sources.filter(s => s.verificationStatus !== "verified");
      assert.equal(bad.length, 0, `Unverified sources: ${bad.map(s => s.documentId)}`);
    });

    await check("Live Section 303: model field is set", async () => {
      assert.ok(typeof liveResult.model === "string" && liveResult.model.length > 0,
        `model=${JSON.stringify(liveResult.model)}`);
    });

    await check("Live Section 303: fallbackReason is null", async () => {
      assert.equal(liveResult.retrieval.fallbackReason, null);
    });

    // Citation validation: answer text must cite Section 303
    await check("Live Section 303: answer text includes a Section 303 citation", async () => {
      const has303 = /section\s+303/i.test(liveResult.answer);
      assert.ok(has303,
        `Expected 'Section 303' in answer. Answer: "${liveResult.answer.slice(0, 200)}"`);
    });

    console.log(`\n     Live answer preview: "${liveResult.answer.slice(0, 160)}..."`);
    console.log(`     Model: ${liveResult.model}`);
    console.log(`     Confidence: ${liveResult.retrieval.confidence.toFixed(4)}`);
    console.log(`     Sources: ${liveResult.sources.map(s => s.sectionNumber).join(", ")}`);
  }

  // ── Final summary ─────────────────────────────────────────────────────────

  await stopServer();

  console.log(`\n${"═".repeat(60)}`);
  console.log(`  INTEGRATION TEST RESULTS`);
  console.log(`${"═".repeat(60)}`);
  console.log(`  Passed  : ${passed}`);
  console.log(`  Failed  : ${failed}`);
  console.log(`  Skipped : ${skipped}`);
  console.log(`  Total   : ${passed + failed + skipped}`);

  if (failed > 0) {
    console.log(`\n  ✗  ${failed} test(s) failed.`);
    process.exit(1);
  } else {
    console.log(`\n  ✓  All executed tests passed.`);
    process.exit(0);
  }
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
