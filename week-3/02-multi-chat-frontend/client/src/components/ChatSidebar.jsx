export default function ChatSidebar({ chats, activeId, onNewChat, onSelect, disabled }) {
  return (
    <aside className="sidebar">
      <button className="new-chat" onClick={onNewChat} disabled={disabled}>+ New chat</button>
      <ul>
        {chats.map((chat) => (
          <li key={chat.id}>
            <button
              className={chat.id === activeId ? "chat-link active" : "chat-link"}
              onClick={() => onSelect(chat.id)}
              disabled={disabled}
              title={chat.id}
            >
              <span>{chat.title}</span>
              <small>{chat.id.slice(0, 8)} · {chat.messages.length} msg</small>
            </button>
          </li>
        ))}
      </ul>
      {disabled && <p className="hint">Switching is disabled until the current request finishes.</p>}
      <p className="hint">Chats exist only in this tab. Refreshing the page clears this list.</p>
    </aside>
  );
}
