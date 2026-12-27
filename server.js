
import "dotenv/config";
import express from "express";
import cors from "cors";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const GEMINI_MODEL = "gemini-3.5-flash-lite";

app.get("/api/health", (req, res) => {
  res.json({
    status: "ASPIDO AI Backend Running",
    provider: "Google Gemini",
    model: GEMINI_MODEL
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        error: "Message is required"
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "Gemini API key is not configured on the server."
      });
    }

    const url =
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{
            text: "You are ASPIDO AI, a helpful, intelligent and friendly AI assistant. Give clear, accurate and useful answers."
          }]
        },
        contents: [{
          role: "user",
          parts: [{
            text: message
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2048
        }
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API Error:", data.error?.message || response.status);

      return res.status(response.status).json({
        error: data.error?.message || "Gemini API request failed."
      });
    }

    const reply = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!reply) {
      return res.status(500).json({
        error: "Gemini returned an empty response."
      });
    }

    res.json({ reply });

  } catch (error) {
    console.error("Server Error:", error.message);

    res.status(500).json({
      error: "AI server request failed."
    });
  }
});

app.listen(PORT, () => {
  console.log(`ASPIDO AI Backend running on port ${PORT}`);
  console.log(`Provider: Google Gemini`);
  console.log(`Model: ${GEMINI_MODEL}`);
});
