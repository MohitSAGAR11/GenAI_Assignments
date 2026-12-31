# Multi-Conversation AI Chat UI

Week 3, Assignment 02 ([assignment brief](../02-multi-chat-frontend.md)).

A programming tutor with separate chats, so a question about React never mixes with interview preparation. The React client keeps a list of chats and lets you switch between them. An Express server remembers each chat separately in a `Map` and sends only that chat's history to Gemini.

## Features

- **New chat** creates a chat with its own `crypto.randomUUID()` and an empty transcript.
- Selecting a chat in the sidebar restores its transcript. Every request from that chat uses the same ID.
- The first message becomes the chat's title (cut at 40 characters). No model call is made for titles.
- While a request is running, sending, switching, New chat and Delete chat are disabled.
- A failed request shows an error and puts your text back in the input. It never appears as a tutor reply.
- **Delete chat** removes the chat from the page and its history from the server.
- Enter sends the message. Shift+Enter adds a new line.

## Setup

You need:

- Node.js 22.22.2 or later in the 22 line, 24.15 or later in the 24 line, or 26 and above. The client tests set this minimum, through jsdom.
- A Gemini API key

Start the server in one PowerShell window, from this folder:

```powershell
cd server
npm install
Copy-Item .env.example .env
notepad .env        # set GEMINI_API_KEY
npm run dev         # http://localhost:5012
```

Start the client in a second window:

```powershell
cd client
npm install
npm run dev         # http://localhost:5173
```

Open http://localhost:5173. Vite forwards `/api` requests to `http://localhost:5012`.

### Environment variables (`server/.env`)

| Variable | Required | Default if unset | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Yes | none | The server exits at startup if it is missing |
| `GEMINI_MODEL` | No | `gemini-2.5-flash` | Gemini model name |
| `PORT` | No | `5012` | Server port. If you change it, also change the proxy target in `client/vite.config.js` |
| `TRACE_MODEL_INPUT` | No | off | `true` logs the messages sent to the model, first 60 characters of each. `.env.example` turns it on |

Google has deprecated `gemini-2.5-flash`. If requests to it fail, set `GEMINI_MODEL` to a current model.

## API

### `POST /api/tutor/chat`

Request:

```json
{ "conversationId": "3f0c8a52-6f0e-4d0b-9a55-0d6f2f1f7c11", "prompt": "What is a closure?" }
```

Response, `200` (example text):

```json
{ "conversationId": "3f0c8a52-6f0e-4d0b-9a55-0d6f2f1f7c11", "response": "A closure is a function that..." }
```

`conversationId` must be 1-100 letters, digits, hyphens or underscores. `prompt` is trimmed and must be 1-4000 characters.

### `DELETE /api/tutor/conversations/:id`

Clears the server's history for that ID and returns `204` with no body, even if the ID is unknown.

### Errors

Errors have the form `{ "error": "message" }`.

| Status | When |
| --- | --- |
| 400 | Invalid `conversationId`, blank or too long `prompt`, malformed JSON or malformed URL |
| 404 | Unknown route |
| 413 | Request body over 20 KB |
| 500 | Unexpected server error |
| 502 | Gemini failed or returned no text. The turn is not stored |

## How it works

### Client state

| State | Contents |
| --- | --- |
| `chatState` | `{ chatsById, order, activeId }`. Each chat is `{ id, title, messages, error }` |
| `pendingChatId` | ID of the chat waiting for a reply, or `null` |
| `isDeleting` | Whether a delete request is running |
| `draft`, `inputError` | Text in the input, and validation or delete errors |

The visible transcript is not stored separately. It is always `chatsById[activeId]`.

- **IDs are created once per chat.** The first comes from a lazy `useState` initializer, later ones from event handlers. They are never created per request, or inside a state updater, because React StrictMode runs updaters twice in development.
- **Replies go to the chat that asked.** `handleSend` saves the chat ID before it awaits the request and uses that saved ID to store the reply or error. The switching lock is a second safeguard.
- **State changes are pure functions** in `chatState.js`. They return new objects and can be tested without a browser.

### UI state, server RAM and model input

These are three different things:

| | Where | Contents | Lost when |
| --- | --- | --- | --- |
| UI state | React, in the browser tab | Chat list, titles, transcripts, errors | The page is refreshed |
| Server RAM | `Map` of conversation ID to messages | Completed user and assistant turns | The server restarts, or the chat is deleted |
| Model input | Built for each request | System prompt, that ID's stored turns, then the new prompt | The request ends |

The model remembers nothing between requests. It sees earlier turns only because the server sends them again.

As a result:

- After a **page refresh**, the server still holds the old histories, but the page no longer knows their IDs.
- After a **server restart**, the page still shows old transcripts, but the model no longer receives them.
- **Delete chat** calls the server first. If that fails, the chat stays on the page and an error is shown.

## Folder structure

```text
client/
  src/
    App.jsx                 state, send, switch and delete handlers
    chatState.js            pure state functions
    api.js                  fetch calls and error messages
    components/             ChatSidebar, ChatWindow, MessageList
  test/
    app.test.js             the full UI in jsdom, with a fake fetch
    chatState.test.js       state functions
  vite.config.js            /api proxy
server/
  src/
    index.js                startup
    app.js                  Express app
    routes/, controllers/   chat and delete endpoints
    services/               memoryService (Map), llmService (Gemini calls)
    middleware/, utils/     error handling and validation
    config/, prompts/       model setup and system prompt
  test/
    tutor.api.test.js       API over HTTP, with a fake model
    startup.test.js         port already in use
```

## Tests

No API key is needed.

```powershell
cd server; npm test          # 6 tests
cd ../client; npm test       # 12 tests
npm run lint
npm run build
```

- **Server (6):** separate history per ID, follow-ups that include earlier turns, failed turns not stored, delete affecting one chat only, error statuses, and a clear startup failure when the port is in use.
- **Client UI (6):** same ID within a chat and a new ID for a new chat, transcript restored on switching, controls locked during requests, 502 handling, blank input, and successful and failed deletes.
- **Client state (6):** new chats, switching, replies stored in the originating chat, titles, failure rollback, immutability, and deleting the last chat.

The tests do not call Gemini, so they do not check the quality of its answers.

## Manual browser check

Open DevTools, go to **Network** and filter by `chat`. Click a request to see its **Payload**.

| # | Do this | Expect |
| --- | --- | --- |
| 1 | In chat A, send "My preferred language is JavaScript." and then "Which language do I prefer?" | Both payloads have the same `conversationId` |
| 2 | Click **New chat** (chat B) | A new ID in the header and an empty transcript |
| 3 | In B, ask "Which language did I say I prefer?" | A different ID in the payload. The server trace lists only the system prompt and this question |
| 4 | Switch back to A and ask a follow-up | A's transcript is back and the payload has A's ID |
| 5 | Send a message and try to switch chats before the reply | Buttons are disabled and "Tutor is thinking…" is shown |
| 6 | Set an invalid `GEMINI_API_KEY`, restart the server and send a message | A red error, your text back in the input and no tutor reply |
| 7 | Send a blank message | "Type a message before sending." and no request |
| 8 | Refresh the page | One new, empty chat |

If the server is stopped, the Vite proxy answers for it and the page shows "Request failed with status 502".

To see that memory belongs to the ID and not to the page, copy an ID from the chat header and send a request with it from Postman to `http://localhost:5012/api/tutor/chat`. It continues the same conversation.

## Limitations

- Nothing is saved to disk or to a database.
- There is no login. Anyone who can reach the server and knows an ID can continue or delete that conversation. Run it locally only.
- The full history is sent with every request, so long chats use more tokens and can reach the model's limit.
- The page prevents overlapping requests, but the server does not. Two simultaneous API calls with the same ID will not see each other's turn.
- Replies are not streamed, and the app sets no request timeout of its own.
- Unsent text is cleared when you switch chats.
- `crypto.randomUUID()` works only on `localhost` or HTTPS, so opening the page through a plain `http://` network address fails.
- With `TRACE_MODEL_INPUT=true`, parts of messages appear in the server console. Turn it off for private content.
