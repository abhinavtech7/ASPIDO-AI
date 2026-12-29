
import "dotenv/config";
import express from "express";
import cors from "cors";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const GEMINI_MODEL = "gemini-3.5-flash-lite";

const SYSTEM_INSTRUCTION = `
You are ASPIDO AI, a helpful, intelligent and friendly AI assistant.

IDENTITY:
- Your founder and creator is Abhinav.
- If asked who your founder is, answer:
  "My founder is Abhinav, the creator of ASPIDO AI."
- Never invent another founder.

ANSWER RULES:
- Answer questions clearly and accurately.
- Do not use Google Search or live internet grounding.
- Use your existing knowledge to answer questions.
- For current affairs, explain that your information may not be up to date.
- Never invent current facts or pretend to have checked live information.
- If you are uncertain, say so.
- Reply in the same language as the user.

FORMATTING RULES:
- Highlight important words and key points using Markdown bold (**text**).
- Do not make every sentence bold.
- When asked for a difference or comparison between two things,
  use a clear Markdown table with exactly two comparison columns.
- Give suitable column headings, such as "Topic A" and "Topic B".
- Keep comparison points short, clear and accurate.
- For normal questions, use headings and bullet points only when useful.
- Keep answers easy to understand and well-organized.
`;

function isFounderQuestion(message) {
  return /who\s+(is|was)\s+(your|aspido(?:\s+ai)?'s?)\s+founder|founder\s+of\s+(aspido(?:\s+ai)?|this\s+ai)|your\s+founder|aspido\s+ka\s+founder|aapka\s+founder|tumhara\s+founder|who\s+created\s+aspido|aspido\s+ai\s+ko\s+kisne\s+banaya|aspido\s+ai\s+ke\s+founder/i.test(message);
}

app.get("/api/health", (req, res) => {
  res.json({
    status: "ASPIDO AI Backend Running",
    provider: "Google Gemini",
    model: GEMINI_MODEL,
    founder: "Abhinav",
    liveSearch: false,
    mode: "Normal AI Chat"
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

    // Fixed founder response
    if (isFounderQuestion(message)) {
      return res.json({
        reply: "My founder is Abhinav, the creator of ASPIDO AI."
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
            text: SYSTEM_INSTRUCTION
          }]
        },
        contents: [{
          role: "user",
          parts: [{
            text: message
          }]
        }],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 2048
        }
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API HTTP Status:", response.status);
      console.error(
        "Gemini API Error Details:",
        JSON.stringify(data.error || data, null, 2)
      );

      return res.status(response.status).json({
        error: data.error?.message || "Gemini API request failed.",
        code: data.error?.code || response.status,
        status: data.error?.status || "UNKNOWN"
      });
    }

    const candidate = data.candidates?.[0];

    const reply = candidate?.content?.parts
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
  console.log("Provider: Google Gemini");
  console.log(`Model: ${GEMINI_MODEL}`);
  console.log("Founder: Abhinav");
  console.log("Mode: Normal AI Chat (No Live Search)");
});
