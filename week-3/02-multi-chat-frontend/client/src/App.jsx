import { useState } from "react";
import { deleteServerConversation, sendChatMessage } from "./api.js";
import {
  addChat,
  appendAssistantMessage,
  appendUserMessage,
  createChat,
  createInitialState,
  markSendFailed,
  removeChat,
  selectChat,
} from "./chatState.js";
import ChatSidebar from "./components/ChatSidebar.jsx";
import ChatWindow from "./components/ChatWindow.jsx";
import "./App.css";

export default function App() {
  // Lazy initializer: the first chat's UUID is created once, not on every render or request.
  const [chatState, setChatState] = useState(createInitialState);
  const [draft, setDraft] = useState("");
  const [pendingChatId, setPendingChatId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [inputError, setInputError] = useState("");

  const activeChat = chatState.chatsById[chatState.activeId];
  const isBusy = pendingChatId !== null || isDeleting;
  const chatList = chatState.order.map((id) => chatState.chatsById[id]);

  function handleNewChat() {
    if (isBusy) return;
    const chat = createChat(); // outside the updater, which StrictMode runs twice
    setChatState((state) => addChat(state, chat));
    setDraft("");
    setInputError("");
  }

  function handleSelectChat(chatId) {
    if (isBusy) return;
    setChatState((state) => selectChat(state, chatId));
    setDraft("");
    setInputError("");
  }

  async function handleSend(event) {
    event.preventDefault();
    if (isBusy) return;

    const prompt = draft.trim();
    if (!prompt) {
      setInputError("Type a message before sending.");
      return;
    }

    // Capture the originating chat BEFORE awaiting; the reply always goes back to this ID.
    const chatId = chatState.activeId;
    const previousTitle = chatState.chatsById[chatId].title;
    const userMessage = { id: crypto.randomUUID(), role: "user", content: prompt };

    setChatState((state) => appendUserMessage(state, chatId, userMessage));
    setDraft("");
    setInputError("");
    setPendingChatId(chatId);

    try {
      const reply = await sendChatMessage(chatId, prompt);
      const assistantMessage = { id: crypto.randomUUID(), role: "assistant", content: reply };
      setChatState((state) => appendAssistantMessage(state, chatId, assistantMessage));
    } catch (error) {
      setChatState((state) => markSendFailed(state, chatId, userMessage.id, error.message, previousTitle));
      setDraft(prompt); // give the text back so the student can retry
    } finally {
      setPendingChatId(null);
    }
  }

  // Bonus: deletes the chat locally AND clears the server-side Map entry for that same ID.
  async function handleDeleteChat() {
    if (isBusy) return;
    const chatId = chatState.activeId;
    const replacement = createChat();
    setInputError("");
    setIsDeleting(true);
    try {
      await deleteServerConversation(chatId);
      setChatState((state) => removeChat(state, chatId, replacement));
      setDraft("");
    } catch (error) {
      setInputError(error.message);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="shell">
      <ChatSidebar
        chats={chatList}
        activeId={chatState.activeId}
        onNewChat={handleNewChat}
        onSelect={handleSelectChat}
        disabled={isBusy}
      />
      <ChatWindow
        chat={activeChat}
        draft={draft}
        onDraftChange={setDraft}
        onSend={handleSend}
        pending={pendingChatId === activeChat.id}
        disabled={isBusy}
        inputError={inputError}
        onDelete={handleDeleteChat}
      />
    </div>
  );
}
