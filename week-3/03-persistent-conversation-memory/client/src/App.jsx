import { useCallback, useEffect, useState } from "react";
import { fetchConversations, fetchMessages, sendChat } from "./api.js";
import "./App.css";

export default function App() {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(() => crypto.randomUUID()); // unsaved new chat until first success
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const busy = pending || loading; // no send or switch while a chat opens, so replies cannot land in the wrong chat

  const refreshList = useCallback(
    () => fetchConversations().then(setConversations).catch((err) => setError(err.message)),
    [],
  );

  useEffect(() => {
    refreshList();
  }, [refreshList]);

  async function openConversation(id) {
    if (busy) return;
    setLoading(true);
    setError("");
    try {
      const data = await fetchMessages(id);
      setActiveId(id);
      setMessages(data.messages);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function newChat() {
    if (busy) return;
    setActiveId(crypto.randomUUID());
    setMessages([]);
    setError("");
  }

  async function handleSend(event) {
    event.preventDefault();
    const prompt = draft.trim();
    if (!prompt || busy) return;
    const chatId = activeId; // captured originating ID
    setPending(true);
    setError("");
    try {
      const data = await sendChat(chatId, prompt);
      setMessages((current) => [...current, { role: "user", content: prompt }, { role: "assistant", content: data.response }]);
      setDraft("");
      await refreshList();
    } catch (err) {
      setError(err.message); // no fabricated assistant message
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <button onClick={newChat} disabled={busy}>+ New chat</button>
        {conversations.map((c) => (
          <button key={c.id} className={c.id === activeId ? "item active" : "item"} onClick={() => openConversation(c.id)} disabled={busy}>
            {c.title}
            <small>{new Date(c.updatedAt).toLocaleString()}</small>
          </button>
        ))}
        <p className="hint">Loaded from MongoDB: still here after a refresh.</p>
      </aside>
      <main className="chat">
        <code>conversationId: {activeId}</code>
        <div className="messages">
          {messages.map((m, i) => (
            <div key={i} className={`bubble ${m.role}`}>{m.content}</div>
          ))}
          {pending && <div className="bubble assistant">Thinking…</div>}
        </div>
        {error && <p className="error">{error}</p>}
        <form onSubmit={handleSend} className="composer">
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ask the tutor…" disabled={pending} />
          <button disabled={busy}>Send</button>
        </form>
      </main>
    </div>
  );
}
