import MessageList from "./MessageList.jsx";

export default function ChatWindow({ chat, draft, onDraftChange, onSend, pending, disabled, inputError, onDelete }) {
  return (
    <section className="chat-window">
      <header className="chat-header">
        <div>
          <h2>{chat.title}</h2>
          <code className="chat-id">conversationId: {chat.id}</code>
        </div>
        <button className="secondary" onClick={onDelete} disabled={disabled}>Delete chat</button>
      </header>

      <MessageList messages={chat.messages} pending={pending} />

      {chat.error && <p className="error">Not sent: {chat.error}</p>}

      <form className="composer" onSubmit={onSend}>
        <textarea
          rows={2}
          value={draft}
          placeholder="Ask the tutor…"
          onChange={(event) => onDraftChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form.requestSubmit();
            }
          }}
          disabled={disabled}
        />
        <button type="submit" disabled={disabled}>{pending ? "Sending…" : "Send"}</button>
      </form>
      {inputError && <p className="error">{inputError}</p>}
    </section>
  );
}
