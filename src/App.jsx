
import React, { useState, useEffect } from "react";

import { auth, db } from "./firebase";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  onAuthStateChanged
} from "firebase/auth";

import {
  collection,
  doc,
  getDocs,
  query,
  orderBy,
  setDoc,
  deleteDoc,
  serverTimestamp
} from "firebase/firestore";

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

const welcomeMessage = {
  role: "assistant",
  content: "Hello! I am ASPIDO AI. How can I help you today?",
};

export default function App() {
  const [active, setActive] = useState("Home");
  const [search, setSearch] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);

  const [messages, setMessages] = useState([welcomeMessage]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // Chat History
  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [chatError, setChatError] = useState("");

  // Firebase Authentication
  const [user, setUser] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState("signup");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Load account chats whenever login status changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setChats([]);
      setActiveChatId(null);
      setMessages([welcomeMessage]);

      if (!currentUser) return;

      setHistoryLoading(true);
      setChatError("");

      try {
        const chatsRef = collection(
          db,
          "users",
          currentUser.uid,
          "chats"
        );

        const chatsQuery = query(
          chatsRef,
          orderBy("updatedAt", "desc")
        );

        const snapshot = await getDocs(chatsQuery);

        const savedChats = snapshot.docs.map((chatDoc) => ({
          id: chatDoc.id,
          ...chatDoc.data()
        }));

        setChats(savedChats);
      } catch (error) {
        console.error("Chat history loading error:", error);
        setChatError(
          "Could not load chat history. Please check Firestore Rules."
        );
      } finally {
        setHistoryLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Signup and Login
  async function handleAuth(e) {
    e.preventDefault();

    setAuthMessage("");
    setAuthLoading(true);

    try {
      const email = authEmail.trim();

      if (authMode === "signup") {
        if (authPassword.length < 6) {
          throw new Error("Password must be at least 6 characters.");
        }

        const result = await createUserWithEmailAndPassword(
          auth,
          email,
          authPassword
        );

        if (authName.trim()) {
          await updateProfile(result.user, {
            displayName: authName.trim()
          });
        }

        setUser(auth.currentUser || result.user);
        setShowAuth(false);
      } else {
        await signInWithEmailAndPassword(
          auth,
          email,
          authPassword
        );

        setAuthMessage("");
        setShowAuth(false);
      }

      setAuthPassword("");
    } catch (error) {
      let errorMessage = error.message;

      if (error.code === "auth/email-already-in-use") {
        errorMessage = "This email already has an account. Please login.";
      } else if (error.code === "auth/invalid-email") {
        errorMessage = "Please enter a valid email address.";
      } else if (
        error.code === "auth/invalid-credential" ||
        error.code === "auth/wrong-password" ||
        error.code === "auth/user-not-found"
      ) {
        errorMessage = "Incorrect email or password.";
      } else if (error.code === "auth/weak-password") {
        errorMessage = "Password must be at least 6 characters.";
      } else if (error.code === "auth/too-many-requests") {
        errorMessage = "Too many attempts. Please try again later.";
      }

      setAuthMessage(errorMessage);
    } finally {
      setAuthLoading(false);
    }
  }

  // Logout
  async function handleLogout() {
    try {
      await signOut(auth);
      setUser(null);
      setChats([]);
      setActiveChatId(null);
      setMessages([welcomeMessage]);
      setAuthMessage("");
    } catch (error) {
      setAuthMessage(error.message);
    }
  }

  // Save chat to the signed-in user's Firestore account
  async function saveChat(chatId, chatMessages, title, isNew = false) {
    if (!user || !chatId) return;

    const chatRef = doc(
      db,
      "users",
      user.uid,
      "chats",
      chatId
    );

    const chatData = {
      title: title || "New Chat",
      messages: chatMessages,
      updatedAt: serverTimestamp()
    };

    if (isNew) {
      chatData.createdAt = serverTimestamp();
    }

    await setDoc(chatRef, chatData, { merge: true });

    setChats((oldChats) => {
      const updated = {
        id: chatId,
        title: title || "New Chat",
        messages: chatMessages,
        updatedAt: new Date()
      };

      const filtered = oldChats.filter((chat) => chat.id !== chatId);

      return [updated, ...filtered];
    });
  }

  // Start a new conversation
  function startNewChat() {
    setActiveChatId(null);
    setMessages([welcomeMessage]);
    setMessage("");
    setChatError("");
  }

  // Open an old conversation
  function openChat(chat) {
    setActiveChatId(chat.id);
    setMessages(
      Array.isArray(chat.messages) && chat.messages.length
        ? chat.messages
        : [welcomeMessage]
    );
    setChatError("");
  }

  // Delete a conversation
  async function deleteChat(chatId) {
    if (!user) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this chat?"
    );

    if (!confirmed) return;

    try {
      await deleteDoc(
        doc(db, "users", user.uid, "chats", chatId)
      );

      setChats((old) =>
        old.filter((chat) => chat.id !== chatId)
      );

      if (activeChatId === chatId) {
        startNewChat();
      }
    } catch (error) {
      setChatError("Could not delete chat: " + error.message);
    }
  }

  // Clear current conversation
  async function clearConversation() {
    if (loading) return;

    if (activeChatId && user) {
      const confirmed = window.confirm(
        "Clear this conversation permanently?"
      );

      if (!confirmed) return;

      try {
        await deleteDoc(
          doc(db, "users", user.uid, "chats", activeChatId)
        );

        setChats((old) =>
          old.filter((chat) => chat.id !== activeChatId)
        );
      } catch (error) {
        setChatError("Could not clear chat: " + error.message);
        return;
      }
    }

    startNewChat();
  }

  // Copy AI response
  async function copyResponse(content) {
    try {
      await navigator.clipboard.writeText(content);
      setChatError("Response copied!");
      setTimeout(() => setChatError(""), 2000);
    } catch {
      setChatError("Copy failed. Please copy the text manually.");
    }
  }

  // AI Chat
  async function sendMessage(e) {
    e?.preventDefault();

    const text = message.trim();

    if (!text || loading) return;

    if (!user) {
      setChatError("Please login to save your chat history.");
      setShowAuth(true);
      setAuthMode("login");
      return;
    }

    const userMessage = {
      role: "user",
      content: text
    };

    const updatedMessages = [...messages, userMessage];

    setMessages(updatedMessages);
    setMessage("");
    setLoading(true);
    setChatError("");

    let chatId = activeChatId;
    const isNew = !chatId;
    const title = isNew
      ? text.slice(0, 45) + (text.length > 45 ? "..." : "")
      : chats.find((chat) => chat.id === chatId)?.title || text.slice(0, 45);

    try {
      // Create a new Firestore chat document when needed
      if (!chatId) {
        const newChatRef = doc(
          collection(db, "users", user.uid, "chats")
        );

        chatId = newChatRef.id;
        setActiveChatId(chatId);
      }

      // Save the user's message immediately
      await saveChat(chatId, updatedMessages, title, isNew);

      const response = await fetch(
        "https://aspido-ai.onrender.com/api/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ message: text }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "AI request failed");
      }

      const assistantMessage = {
        role: "assistant",
        content: data.reply || "I could not generate a response."
      };

      const finalMessages = [
        ...updatedMessages,
        assistantMessage
      ];

      setMessages(finalMessages);

      // Save AI response to Firestore
      await saveChat(chatId, finalMessages, title);
    } catch (error) {
      const errorMessage = {
        role: "assistant",
        content:
          "Connection error: " +
          error.message +
          ". Please check that ASPIDO Backend and Ollama are running."
      };

      const finalMessages = [
        ...updatedMessages,
        errorMessage
      ];

      setMessages(finalMessages);

      if (chatId) {
        try {
          await saveChat(chatId, finalMessages, title, isNew);
        } catch (saveError) {
          console.error("Chat save error:", saveError);
          setChatError(
            "Chat could not be saved. Check your internet and Firestore Rules."
          );
        }
      }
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

            {user ? (
              <>
                <button
                  className="avatar"
                  title={user.displayName || user.email || "Profile"}
                >
                  {(user.displayName || user.email || "A")
                    .charAt(0)
                    .toUpperCase()}
                </button>

                <button onClick={handleLogout} title="Logout">
                  Logout
                </button>
              </>
            ) : (
              <button
                onClick={() => {
                  setAuthMode("signup");
                  setAuthMessage("");
                  setShowAuth(true);
                }}
              >
                Sign Up / Login
              </button>
            )}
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
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px"
            }}>
              <div>
                <h1>ASPIDO AI Chat ✦</h1>
                <p>Powered by Ollama • llama3.2:3b</p>
                <p style={{ color: "#75d6ff", fontSize: "12px", marginTop: "5px" }}>
                  {user
                    ? `Logged in as ${user.email} • Chat history sync enabled`
                    : "Login to save your chat history"}
                </p>
              </div>

              <button
                onClick={startNewChat}
                style={chatButtonStyle}
              >
                + New Chat
              </button>
            </div>

            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
              gap: "15px",
              flex: 1
            }}>
              {/* Chat History */}
              <aside style={{
                padding: "13px",
                borderRadius: "15px",
                background: "rgba(10,22,48,0.85)",
                border: "1px solid rgba(80,150,255,0.25)",
                minWidth: 0
              }}>
                <h3 style={{ fontSize: "14px", marginBottom: "13px" }}>
                  Chat History
                </h3>

                {historyLoading ? (
                  <p style={smallTextStyle}>Loading chats...</p>
                ) : !user ? (
                  <p style={smallTextStyle}>
                    Login to save and view your chats.
                  </p>
                ) : chats.length === 0 ? (
                  <p style={smallTextStyle}>
                    No saved chats yet. Start a new conversation!
                  </p>
                ) : (
                  <div style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "7px",
                    maxHeight: "430px",
                    overflowY: "auto"
                  }}>
                    {chats.map((chat) => (
                      <div
                        key={chat.id}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "5px",
                          padding: "8px",
                          borderRadius: "9px",
                          background:
                            activeChatId === chat.id
                              ? "#173d78"
                              : "#101e38",
                          border:
                            activeChatId === chat.id
                              ? "1px solid #398bff"
                              : "1px solid transparent"
                        }}
                      >
                        <button
                          onClick={() => openChat(chat)}
                          title={chat.title || "Open chat"}
                          style={{
                            flex: 1,
                            minWidth: 0,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            textAlign: "left",
                            background: "transparent",
                            border: "none",
                            color: "white",
                            fontSize: "11px",
                            padding: "4px"
                          }}
                        >
                          {chat.title || "New Chat"}
                        </button>

                        <button
                          onClick={() => deleteChat(chat.id)}
                          title="Delete chat"
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "#ff8b9b",
                            padding: "4px",
                            fontSize: "15px"
                          }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </aside>

              {/* Conversation */}
              <div style={{
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
                gap: "12px"
              }}>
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
                    <div
                      key={index}
                      style={{
                        display: "flex",
                        justifyContent:
                          item.role === "user" ? "flex-end" : "flex-start",
                        marginBottom: "15px"
                      }}
                    >
                      <div style={{
                        maxWidth: "85%",
                        padding: "13px 17px",
                        borderRadius: "14px",
                        background:
                          item.role === "user" ? "#175bd8" : "#172b4b",
                        color: "white",
                        whiteSpace: "pre-wrap",
                        lineHeight: 1.6,
                        overflowWrap: "anywhere"
                      }}>
                        <div style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "15px",
                          marginBottom: "5px"
                        }}>
                          <strong>
                            {item.role === "user" ? "You" : "ASPIDO AI"}
                          </strong>

                          {item.role === "assistant" && (
                            <button
                              onClick={() => copyResponse(item.content)}
                              title="Copy response"
                              style={{
                                background: "transparent",
                                border: "none",
                                color: "#8ecbff",
                                fontSize: "11px"
                              }}
                            >
                              Copy
                            </button>
                          )}
                        </div>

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

                {chatError && (
                  <p style={{
                    color: chatError.includes("copied")
                      ? "#55edaa"
                      : "#ff9999",
                    fontSize: "12px"
                  }}>
                    {chatError}
                  </p>
                )}

                <div style={{
                  display: "flex",
                  justifyContent: "flex-end"
                }}>
                  <button
                    onClick={clearConversation}
                    disabled={loading}
                    style={{
                      background: "transparent",
                      border: "1px solid #536b91",
                      color: "#b9c9e6",
                      borderRadius: "9px",
                      padding: "7px 12px",
                      fontSize: "11px"
                    }}
                  >
                    Clear Conversation
                  </button>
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
              </div>
            </div>
          </section>

        ) : active === "Home" ? (
          <>
            <section className="hero">
              <div className="hero-copy">
                <span className="welcome-pill">
                  🚀 Welcome to ASPIDO
                </span>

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
                  <div>
                    <b>🚀 10M+</b>
                    <span>Happy Users</span>
                  </div>
                  <div>
                    <b>⭐ 99.9%</b>
                    <span>Uptime</span>
                  </div>
                  <div>
                    <b>⚡ Ultra Fast</b>
                    <span>AI Response</span>
                  </div>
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

                <span className="online-status">
                  ● SYSTEM ONLINE
                </span>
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

              <div className="footer-feature">
                ⚡<span>Super Fast</span>
              </div>
              <div className="footer-feature">
                ⬡<span>100% Secure</span>
              </div>
              <div className="footer-feature">
                ∞<span>Unlimited Access</span>
              </div>
              <div className="footer-feature">
                ◎<span>Cross-Platform</span>
              </div>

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
                <span className="founder-label">
                  ✦ MEET THE FOUNDER
                </span>

                <h2>
                  The Vision Behind <span>ASPIDO</span>
                </h2>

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

      {/* Firebase Signup / Login Popup */}
      {showAuth && (
        <div
          onClick={() => setShowAuth(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(0,0,0,0.78)",
            backdropFilter: "blur(8px)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: "20px"
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "420px",
              position: "relative",
              padding: "30px",
              borderRadius: "20px",
              background: "#101b32",
              border: "1px solid rgba(80,150,255,0.4)",
              boxShadow: "0 20px 70px rgba(0,0,0,0.6)",
              color: "white"
            }}
          >
            <button
              type="button"
              onClick={() => setShowAuth(false)}
              style={{
                position: "absolute",
                right: "15px",
                top: "12px",
                border: "none",
                background: "transparent",
                color: "white",
                fontSize: "26px",
                cursor: "pointer"
              }}
            >
              ×
            </button>

            <div style={{ textAlign: "center", marginBottom: "25px" }}>
              <div style={{
                width: "55px",
                height: "55px",
                margin: "0 auto 12px",
                borderRadius: "15px",
                background: "linear-gradient(135deg,#1769e0,#8b5cf6)",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                fontSize: "28px",
                fontWeight: "bold"
              }}>
                A
              </div>

              <h2 style={{ margin: "0 0 8px" }}>
                {authMode === "signup"
                  ? "Create Your Account"
                  : "Welcome Back"}
              </h2>

              <p style={{ color: "#9bb1d1", margin: 0 }}>
                {authMode === "signup"
                  ? "Join the ASPIDO AI universe"
                  : "Login to your ASPIDO account"}
              </p>
            </div>

            <form
              onSubmit={handleAuth}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "14px"
              }}
            >
              {authMode === "signup" && (
                <input
                  type="text"
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  placeholder="Your full name"
                  autoComplete="name"
                  required
                  style={authInputStyle}
                />
              )}

              <input
                type="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="Email address"
                autoComplete="email"
                required
                style={authInputStyle}
              />

              <input
                type="password"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="Password (minimum 6 characters)"
                autoComplete={
                  authMode === "signup"
                    ? "new-password"
                    : "current-password"
                }
                minLength={6}
                required
                style={authInputStyle}
              />

              {authMessage && (
                <p
                  role="alert"
                  style={{
                    color: "#ff8585",
                    fontSize: "13px",
                    margin: 0,
                    overflowWrap: "anywhere"
                  }}
                >
                  {authMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading}
                style={{
                  padding: "14px",
                  border: "none",
                  borderRadius: "10px",
                  background: "linear-gradient(135deg,#1769e0,#7048e8)",
                  color: "white",
                  fontSize: "15px",
                  fontWeight: "bold",
                  cursor: authLoading ? "wait" : "pointer",
                  opacity: authLoading ? 0.7 : 1
                }}
              >
                {authLoading
                  ? "Please wait..."
                  : authMode === "signup"
                    ? "Create Account"
                    : "Login"}
              </button>
            </form>

            <p style={{
              textAlign: "center",
              color: "#aabbd5",
              marginTop: "22px",
              fontSize: "14px"
            }}>
              {authMode === "signup"
                ? "Already have an account?"
                : "Don't have an account?"}

              <button
                type="button"
                onClick={() => {
                  setAuthMode(
                    authMode === "signup" ? "login" : "signup"
                  );
                  setAuthMessage("");
                }}
                style={{
                  marginLeft: "7px",
                  border: "none",
                  background: "transparent",
                  color: "#62a5ff",
                  fontWeight: "bold",
                  cursor: "pointer"
                }}
              >
                {authMode === "signup" ? "Login" : "Sign Up"}
              </button>
            </p>
          </div>
        </div>
      )}

    </div>
  );
}

const authInputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "14px",
  borderRadius: "10px",
  border: "1px solid #31517c",
  background: "#0b1427",
  color: "white",
  outline: "none",
  fontSize: "14px"
};

const chatButtonStyle = {
  padding: "11px 17px",
  borderRadius: "10px",
  background: "linear-gradient(90deg,#8715ff,#075dff)",
  border: "1px solid #927aff",
  color: "white",
  fontWeight: "700",
  cursor: "pointer"
};

const smallTextStyle = {
  color: "#9caed8",
  fontSize: "11px",
  lineHeight: 1.6
};
