const express = require("express");
const router = express.Router();
const axios = require("axios");
const Conversation = require("../models/Conversation");

console.log(
  "KEY LOADED:",
  process.env.OPENROUTER_API_KEY ? "YES" : "NO - KEY MISSING!",
);

router.post("/ask-ai", async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) return res.status(400).json({ error: "Prompt is required" });

  const models = [
    "openrouter/free", // Auto-selects any working free model
    "google/gemma-3-27b-it:free",
    "meta-llama/llama-3.3-70b-instruct:free",
    "nvidia/llama-3.1-nemotron-nano-8b-v1:free",
    "allenai/olmo-3.1-32b-think:free",
  ];

  let lastError = null;

  for (const model of models) {
    try {
      console.log(`Trying model: ${model}`);
      const response = await axios.post(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          model,
          messages: [{ role: "user", content: prompt }],
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:5173",
            "X-Title": "MERN-AI-Flow",
          },
        },
      );

      const answer = response.data.choices[0].message.content;
      console.log(`✅ Success with model: ${model}`);
      return res.json({ answer, model });
    } catch (err) {
      console.warn(`❌ Failed: ${model} →`, err.response?.data?.error?.message);
      lastError = err;
    }
  }

  res.status(500).json({
    error:
      lastError?.response?.data || lastError?.message || "All models failed",
  });
});

router.post("/save", async (req, res) => {
  const { prompt, response } = req.body;
  try {
    const doc = await Conversation.create({ prompt, response });
    res.json({ success: true, id: doc._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
