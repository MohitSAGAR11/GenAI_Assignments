export const TITLE_LENGTH = 40;

// A new chat: its own stable UUID and an empty transcript. Called only on New Chat / first render.
export function createChat() {
  return { id: crypto.randomUUID(), title: "New chat", messages: [], error: "" };
}

export function createInitialState() {
  const first = createChat();
  return { chatsById: { [first.id]: first }, order: [first.id], activeId: first.id };
}

export function titleFromPrompt(prompt) {
  const clean = prompt.replace(/\s+/g, " ").trim();
  return clean.length > TITLE_LENGTH ? `${clean.slice(0, TITLE_LENGTH)}…` : clean;
}

// Immutably replace one chat inside the state.
export function updateChat(state, chatId, updater) {
  const chat = state.chatsById[chatId];
  if (!chat) return state;
  return { ...state, chatsById: { ...state.chatsById, [chatId]: updater(chat) } };
}

export function addChat(state, chat) {
  return { chatsById: { ...state.chatsById, [chat.id]: chat }, order: [chat.id, ...state.order], activeId: chat.id };
}

export function selectChat(state, chatId) {
  return state.chatsById[chatId] ? { ...state, activeId: chatId } : state;
}

export function appendUserMessage(state, chatId, message) {
  return updateChat(state, chatId, (chat) => ({
    ...chat,
    title: chat.messages.length === 0 ? titleFromPrompt(message.content) : chat.title,
    error: "",
    messages: [...chat.messages, message],
  }));
}

export function appendAssistantMessage(state, chatId, message) {
  return updateChat(state, chatId, (chat) => ({ ...chat, messages: [...chat.messages, message] }));
}

// On failure: remove the unsent user message (the server did not store it) and record the error.
export function markSendFailed(state, chatId, messageId, error, previousTitle) {
  return updateChat(state, chatId, (chat) => ({
    ...chat,
    title: previousTitle,
    error,
    messages: chat.messages.filter((message) => message.id !== messageId),
  }));
}

// Bonus: local delete. `replacement` is used only when the last chat is removed. The caller creates it
// so this stays a pure function (StrictMode runs state updaters twice).
export function removeChat(state, chatId, replacement) {
  const chatsById = Object.fromEntries(Object.entries(state.chatsById).filter(([id]) => id !== chatId));
  const order = state.order.filter((id) => id !== chatId);
  if (order.length === 0) return addChat({ chatsById, order }, replacement);
  const activeId = state.activeId === chatId ? order[0] : state.activeId;
  return { chatsById, order, activeId };
}
