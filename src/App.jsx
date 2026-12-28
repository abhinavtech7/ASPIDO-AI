
import React, { useState } from "react";

const navigation = [
  ["⌂", "Home"],
  ["▣", "AI Chat"],
  ["▧", "Image Studio"],
  ["▶", "Video Studio"],
  ["♬", "Voice Studio"],
  ["</>", "Code Studio"],
  ["▤", "Document Studio"],
  ["⌕", "Research"],
  ["▦", "AI Workspace"],
  ["✿", "Plugins"],
  ["♛", "Upgrade Center"],
  ["⚙", "Settings"],
  ["☏", "Help & Support"],
];

const tools = [
  ["✦", "AI Chat", "Smart AI Assistant", "blue"],
  ["▧", "Image Studio", "Generate & Edit", "purple"],
  ["▶", "Video Studio", "Create Videos", "cyan"],
  ["♬", "Voice Studio", "Talk & Convert", "purple"],
  ["</>", "Code Studio", "Write & Debug", "green"],
  ["▤", "Document Studio", "Create Documents", "orange"],
  ["⌕", "Research", "Deep Research", "green"],
  ["▣", "AI Workspace", "Manage Projects", "purple"],
  ["✿", "Plugins", "Extend Features", "cyan"],
  ["♛", "Upgrade Center", "Get Premium", "gold"],
];

export default function App() {
  const [active, setActive] = useState("Home");
  const [search, setSearch] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hello! I am ASPIDO AI. How can I help you today?",
    },
  ]);

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function sendMessage(e) {
    e?.preventDefault();

    const text = message.trim();
    if (!text || loading) return;

    setMessages((old) => [...old, { role: "user", content: text }]);
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch("https://aspido-ai.onrender.com/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "AI request failed");
      }

      setMessages((old) => [
        ...old,
        { role: "assistant", content: data.reply },
      ]);
    } catch (error) {
      setMessages((old) => [
        ...old,
        {
          role: "assistant",
          content: "Connection error: " + error.message +
            ". Please check that ASPIDO Backend and Ollama are running.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">A</div>
          <div>
            <h2>ASPIDO</h2>
            <span>Next Gen AI Platform</span>
          </div>
        </div>

        <nav className="navigation">
          {navigation.map(([icon, name]) => (
            <button
              key={name}
              className={`nav-item ${active === name ? "selected" : ""}`}
              onClick={() => setActive(name)}
            >
              <span className="nav-icon">{icon}</span>
              <span>{name}</span>
              {name === "Plugins" && <small>NEW</small>}
            </button>
          ))}
        </nav>

        <div className="sidebar-pro">
          <div className="pro-heading">👑 ASPIDO PRO</div>
          <p>Unlock more features</p>
          <button onClick={() => setActive("Upgrade Center")}>
            Upgrade Now →
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="search-box">
            <span>⌕</span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search anything in Aspido..."
            />
            <span>›</span>
          </div>

          <div className="top-actions">
            <button title="Theme">☼</button>
            <button
              title="Notifications"
              onClick={() => setShowNotifications(!showNotifications)}
            >
              ♧<sup>2</sup>
            </button>
            <button className="avatar" title="Profile">A</button>
          </div>

          {showNotifications && (
            <div className="notification-panel">
              <h3>Notifications</h3>
              <p>Welcome to ASPIDO AI!</p>
              <p>Explore your AI workspace.</p>
            </div>
          )}
        </header>

        {active === "AI Chat" ? (
          <section style={{
            padding: "25px",
            minHeight: "75vh",
            display: "flex",
            flexDirection: "column",
            gap: "18px"
          }}>
            <div>
              <h1>ASPIDO AI Chat ✦</h1>
              <p>Powered by Ollama • llama3.2:3b</p>
            </div>

            <div style={{
              flex: 1,
              minHeight: "350px",
              maxHeight: "55vh",
              overflowY: "auto",
              padding: "18px",
              borderRadius: "16px",
              background: "rgba(20,35,65,0.65)",
              border: "1px solid rgba(80,150,255,0.25)"
            }}>
              {messages.map((item, index) => (
                <div key={index} style={{
                  display: "flex",
                  justifyContent: item.role === "user" ? "flex-end" : "flex-start",
                  marginBottom: "15px"
                }}>
                  <div style={{
                    maxWidth: "80%",
                    padding: "13px 17px",
                    borderRadius: "14px",
                    background: item.role === "user"
                      ? "#175bd8"
                      : "#172b4b",
                    color: "white",
                    whiteSpace: "pre-wrap",
                    lineHeight: 1.6,
                    overflowWrap: "anywhere"
                  }}>
                    <strong style={{ display: "block", marginBottom: "5px" }}>
                      {item.role === "user" ? "You" : "ASPIDO AI"}
                    </strong>
                    {item.content}
                  </div>
                </div>
              ))}

              {loading && (
                <p style={{ color: "#8fc4ff" }}>
                  ASPIDO AI is thinking...
                </p>
              )}
            </div>

            <form
              onSubmit={sendMessage}
              style={{ display: "flex", gap: "10px" }}
            >
              <input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ask anything to ASPIDO AI..."
                disabled={loading}
                style={{
                  flex: 1,
                  minWidth: 0,
                  padding: "15px",
                  borderRadius: "12px",
                  color: "white",
                  background: "#142440",
                  border: "1px solid #315b91",
                  outline: "none"
                }}
              />
              <button
                type="submit"
                disabled={loading || !message.trim()}
                style={{
                  padding: "0 22px",
                  borderRadius: "12px",
                  background: "#1769e0",
                  color: "white",
                  border: "none",
                  cursor: "pointer"
                }}
              >
                {loading ? "..." : "Send ➤"}
              </button>
            </form>
          </section>
        ) : active === "Home" ? (
          <>
            <section className="hero">
              <div className="hero-copy">
                <span className="welcome-pill">🚀 Welcome to ASPIDO</span>
                <h1>
                  Beyond Intelligence.
                  <br />
                  <span>With ASPIDO.</span>
                </h1>
                <p>Create • Innovate • Explore the Future of AI</p>
                <button
                  className="journey-button"
                  onClick={() => setActive("AI Chat")}
                >
                  ⚡ Start Your Journey →
                </button>

                <div className="stats">
                  <div><b>🚀 10M+</b><span>Happy Users</span></div>
                  <div><b>⭐ 99.9%</b><span>Uptime</span></div>
                  <div><b>⚡ Ultra Fast</b><span>AI Response</span></div>
                </div>
              </div>

              <div className="energy-art">
                <div className="energy-planet">
                  <img
                    src="/aspido-robot.webp"
                    alt="ASPIDO AI Robot"
                    className="aspido-robot"
                  />
                </div>
                <div className="energy-ring"></div>
                <div className="energy-orbit orbit-one"></div>
                <div className="energy-orbit orbit-two"></div>
                <div className="energy-spark spark-one">✧</div>
                <div className="energy-spark spark-two">✦</div>
              </div>
            </section>

            <section className="tools-section">
              <div className="section-title">
                <div>
                  <h2>Explore AI Tools</h2>
                  <p>Your complete AI universe</p>
                </div>
                <span className="online-status">● SYSTEM ONLINE</span>
              </div>

              <div className="tool-grid">
                {tools.map(([icon, name, description, color]) => (
                  <button
                    className={`tool-card ${color}`}
                    key={name}
                    onClick={() => setActive(name)}
                  >
                    <span className="tool-icon">{icon}</span>
                    <h3>{name}</h3>
                    <p>{description}</p>
                    <span className="tool-arrow">→</span>
                  </button>
                ))}
              </div>
            </section>

            <aside className="right-panels">
              <div className="assistant-card">
                <span className="assistant-symbol">✦</span>
                <h3>ASPIDO AI Assistant</h3>
                <span className="online-dot">● Online</span>
                <div className="assistant-message">
                  Hello! Welcome to ASPIDO.
                  <br />
                  How can I help you today?
                </div>
                <button onClick={() => setActive("AI Chat")}>
                  Chat Now →
                </button>
              </div>

              <div className="updates-card">
                <div className="panel-heading">
                  <h3>Latest Updates</h3>
                  <span>View All →</span>
                </div>

                <div className="update-item">
                  <b>✦</b>
                  <div>
                    <strong>New AI Image Model</strong>
                    <p>Explore image creation!</p>
                  </div>
                  <small>NEW</small>
                </div>

                <div className="update-item">
                  <b>⌘</b>
                  <div>
                    <strong>Advanced Code Assistant</strong>
                    <p>Explore coding tools!</p>
                  </div>
                  <small>NEW</small>
                </div>

                <div className="update-item">
                  <b>♫</b>
                  <div>
                    <strong>Voice Studio</strong>
                    <p>Discover voice features!</p>
                  </div>
                  <small>NEW</small>
                </div>
              </div>

              <div className="right-pro">
                <span>👑</span>
                <h2>ASPIDO PRO</h2>
                <p>Go Premium. Unlock the Limitless AI.</p>
                <button onClick={() => setActive("Upgrade Center")}>
                  Upgrade Now →
                </button>
              </div>
            </aside>

            <footer className="bottom-banner">
              <div className="footer-brand">
                <span>A</span>
                <div>
                  <h2>ASPIDO</h2>
                  <p>Your AI Superpower</p>
                </div>
              </div>
              <div className="footer-feature">⚡<span>Super Fast</span></div>
              <div className="footer-feature">⬡<span>100% Secure</span></div>
              <div className="footer-feature">∞<span>Unlimited Access</span></div>
              <div className="footer-feature">◎<span>Cross-Platform</span></div>
              <div className="footer-message">
                Build a Smarter Future
                <br />with ASPIDO →
              </div>
            </footer>
                      <section className="founder-section">
              <div className="founder-image-box">
                <div className="founder-glow"></div>
                <img
                  src="/founder.png"
                  alt="Abhinav"
                  className="founder-image"
                />
              </div>

              <div className="founder-info">
                <span className="founder-label">✦ MEET THE FOUNDER</span>
                <h2>The Vision Behind <span>ASPIDO</span></h2>
                <h3>Abhinav</h3>
                <p className="founder-role">
                  Founder & Creator of ASPIDO AI
                </p>
                <p className="founder-description">
                  ASPIDO AI was created with a vision to bring powerful
                  artificial intelligence tools together in one platform.
                  Our mission is to make AI accessible, creative and useful
                  for everyone.
                </p>
                <div className="founder-tag">
                  🚀 Building the Future with AI
                </div>
              </div>
            </section>
          </>
        ) : (
          <section style={{ padding: "35px" }}>
            <h1>{active}</h1>
            <p>This ASPIDO module is coming next.</p>
            <button onClick={() => setActive("Home")}>
              ← Back to Dashboard
            </button>
          </section>
        )}
      </main>
    </div>
  );
}
