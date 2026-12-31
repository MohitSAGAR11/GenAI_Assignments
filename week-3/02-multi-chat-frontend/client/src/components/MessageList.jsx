import { useEffect, useRef } from "react";

export default function MessageList({ messages, pending }) {
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, pending]);

  return (
    <div className="messages">
      {messages.length === 0 && !pending && <p className="empty">Start the conversation. This chat has its own memory.</p>}
      {messages.map((message) => (
        <div key={message.id} className={`bubble ${message.role}`}>
          <span className="role">{message.role === "user" ? "You" : "Tutor"}</span>
          <p>{message.content}</p>
        </div>
      ))}
      {pending && <div className="bubble assistant pending">Tutor is thinking…</div>}
      <div ref={endRef} />
    </div>
  );
}
