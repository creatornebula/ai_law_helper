const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

const PORT = process.env.PORT || 3000;
const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const AI_MODEL = process.env.AI_MODEL || "qwen3:4b";

app.use(cors());
app.use(express.json());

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
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: AI_MODEL,
        prompt,
        stream: false,
      }),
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

    res.status(500).json({
      success: false,
      error: "Unable to communicate with Ollama",
      details: error.message,
    });
  }
});

app.listen(PORT, () => {
  console.log(
    `AI Law Helper backend running on http://localhost:${PORT}`
  );
  console.log(`AI model: ${AI_MODEL}`);
  console.log(`Ollama: ${OLLAMA_URL}`);
});