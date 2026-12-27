
import express from "express";
import cors from "cors";

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({
    status: "ASPIDO AI Backend Running",
    provider: "Ollama",
    model: "llama3.2:3b"
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message is required" });
    }

    const response = await fetch("http://127.0.0.1:11434/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "llama3.2:3b",
        messages: [{ role: "user", content: message }],
        stream: false
      })
    });

    if (!response.ok) {
      throw new Error(`Ollama returned ${response.status}`);
    }

    const data = await response.json();
    res.json({ reply: data.message?.content || "No response received." });

  } catch (error) {
    console.error("Ollama error:", error.message);
    res.status(500).json({
      error: "Ollama connection failed. Check that Ollama is running."
    });
  }
});

app.listen(PORT, () => {
  console.log(`ASPIDO AI Backend running at http://localhost:${PORT}`);
});
