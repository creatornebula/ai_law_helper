"use strict";

const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { initializeLegalData } = require("./src/rag/legalDataRuntime");
const { askLegalQuestion } = require("./src/services/legalQuestionService");

const app = express();

const PORT = process.env.PORT || 3000;
const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const AI_MODEL = process.env.CHAT_MODEL || process.env.AI_MODEL || "qwen3:4b";

const MAX_QUESTION_LENGTH = 1000;
const OLLAMA_TIMEOUT_MS = 60_000;

// Middleware must be registered BEFORE the routes that read req.body.
app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "AI Law Helper backend is running",
  });
});

app.post("/api/test-ai", async (req, res) => {
  try {
    const prompt =
      req.body?.prompt ||
      "Explain what an FIR is in simple language in one paragraph.";

    const response = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: AI_MODEL, prompt, stream: false }),
      signal: AbortSignal.timeout(OLLAMA_TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new Error(`Ollama returned HTTP ${response.status}`);
    }

    const data = await response.json();

    res.json({
      success: true,
      model: AI_MODEL,
      response: data.response,
    });
  } catch (error) {
    console.error("Ollama error:", error);

    res.status(502).json({
      success: false,
      error: "Unable to communicate with Ollama",
    });
  }
});

app.post("/api/legal/question", async (req, res) => {
  const question = req.body?.question;

  if (typeof question !== "string" || !question.trim()) {
    return res.status(400).json({
      success: false,
      error: "Legal question is required.",
    });
  }

  if (question.length > MAX_QUESTION_LENGTH) {
    return res.status(400).json({
      success: false,
      error: `Question must be at most ${MAX_QUESTION_LENGTH} characters.`,
    });
  }

  try {
    const result = await askLegalQuestion(question.trim());

    const { diagnostics, ...publicResult } = result;

    res.json({
      success: true,
      ...publicResult,
      ...(process.env.NODE_ENV === "development" ? { diagnostics } : {}),
    });
  } catch (error) {
    console.error("Legal question error:", error);

    res.status(500).json({
      success: false,
      error: "Unable to process legal question",
    });
  }
});

app.use((req, res) => {
  res.status(404).json({ success: false, error: "Route not found" });
});

// Also catches malformed JSON bodies from express.json() (error.status === 400).
app.use((error, req, res, next) => {
  const status = error.status >= 400 && error.status < 500 ? error.status : 500;

  if (status === 500) {
    console.error("Unhandled server error:", error);
  }

  res.status(status).json({
    success: false,
    error: status === 500 ? "Internal server error" : "Invalid request",
  });
});

// Start listening only once legal data is ready (works if init is sync or async).
Promise.resolve(initializeLegalData())
  .then(() => {
    app.listen(PORT, () => {
      console.log(`AI Law Helper backend running on http://localhost:${PORT}`);
      console.log(`AI model: ${AI_MODEL}`);
      console.log(`Ollama: ${OLLAMA_URL}`);
    });
  })
  .catch((error) => {
    console.error("Failed to initialize legal data:", error);
    process.exit(1);
  });
