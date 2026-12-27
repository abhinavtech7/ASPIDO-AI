
import "dotenv/config";
import express from "express";
import cors from "cors";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const GEMINI_MODEL = "gemini-3.5-flash-lite";

// ASPIDO AI identity
const SYSTEM_INSTRUCTION = `
You are ASPIDO AI, an intelligent and helpful AI assistant.

IDENTITY:
- Your founder and creator is Abhinav.
- If asked "Who is your founder?", answer:
  "My founder is Abhinav, the creator of ASPIDO AI."
- Never invent another founder.
- Do not confuse ASPIDO AI with other companies.

ACCURACY:
- Give clear, accurate and useful answers.
- For current information, use Google Search when it is available.
- Prefer official government websites for government information.
- Never pretend that you searched the internet if no search was performed.
- If current information cannot be verified, clearly say so.
- Mention dates when answering time-sensitive questions.
- Reply in the language used by the user.
`;

// Detect questions about ASPIDO AI's founder
function isFounderQuestion(message) {
  return /who\s+(is|was)\s+(your|aspido(?:\s+ai)?'s?)\s+founder|founder\s+of\s+(aspido(?:\s+ai)?|this\s+ai)|your\s+founder|aspido\s+ka\s+founder|aapka\s+founder|tumhara\s+founder|who\s+created\s+aspido|aspido\s+ai\s+ko\s+kisne\s+banaya|aspido\s+ai\s+ke\s+founder/i.test(message);
}

// Detect questions that need fresh information
function needsLiveSearch(message) {
  return /\b(current|currently|latest|today|tonight|now|right now|recent|breaking|live|news|price|weather|2026|2027|who is the current)\b|आज|अभी|वर्तमान|मौजूदा|ताज़ा|ताजा|लेटेस्ट|समाचार|मुख्यमंत्री|प्रधानमंत्री|अभी कौन|वर्तमान में/i.test(message);
}

app.get("/api/health", (req, res) => {
  res.json({
    status: "ASPIDO AI Backend Running",
    provider: "Google Gemini",
    model: GEMINI_MODEL,
    founder: "Abhinav",
    liveSearch: "Google Search Grounding"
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

    // Give a fixed, reliable answer about ASPIDO AI's founder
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

    const useLiveSearch = needsLiveSearch(message);

    const url =
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const requestBody = {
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
    };

    // Enable Google Search only for questions needing fresh information
    if (useLiveSearch) {
      requestBody.tools = [{
        google_search: {}
      }];
    }

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(requestBody)
    });

    const data = await response.json();

    if (!response.ok) {
      console.error(
        "Gemini API Error:",
        data.error?.message || response.status
      );

      return res.status(response.status).json({
        error: data.error?.message || "Gemini API request failed."
      });
    }

    const candidate = data.candidates?.[0];

    let reply = candidate?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!reply) {
      return res.status(500).json({
        error: "Gemini returned an empty response."
      });
    }

    // Add sources when Google Search was actually used
    const grounding = candidate?.groundingMetadata;

    if (grounding) {
      const queries = grounding.webSearchQueries || [];
      const sources = (grounding.groundingChunks || [])
        .filter(chunk => chunk.web?.uri)
        .slice(0, 3);

      if (queries.length) {
        reply += "\n\nLive searches: " + queries.join("; ");
      }

      if (sources.length) {
        reply += "\n\nSources:\n" + sources
          .map(source =>
            `${source.web.title || source.web.domain}: ${source.web.uri}`
          )
          .join("\n");
      }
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
  console.log(`Founder: Abhinav`);
  console.log(`Live Search: Enabled for current-information questions`);
});
