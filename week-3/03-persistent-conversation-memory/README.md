# Persistent AI Conversation History

A programming tutor API that stores its conversations in MongoDB. Stop the server, start it again, send the same conversation ID, and the tutor still receives everything said earlier. A small React client lists saved chats and reopens them after a browser refresh.

**Stack:** Node.js, Express 5, Mongoose, LangChain with Google Gemini, React with Vite.

## Features

- Chat endpoint that includes the stored history of that conversation in every model call.
- Separate conversations: only messages with the requested ID are loaded.
- Read-only endpoints to list conversations and fetch one conversation's messages. They never call the model.
- A turn is written only after the model has answered, so a provider failure stores nothing.
- Distinct errors for bad input (400), unknown conversations (404), provider failures (502) and database failures (500).
- React client with a chat list, new chat and reopen.

## How it works

```text
POST /api/tutor/chat { conversationId, prompt }
  1. Validate the input                             -> 400 if invalid
  2. Load this conversation's messages from MongoDB -> 500 if the database fails
  3. Build [system, ...history, current prompt]
  4. Call Gemini                                    -> 502 if it fails; nothing is written
  5. Upsert the conversation                        -> 500 if the database fails
  6. Insert the user and assistant messages         -> 500 if the database fails
  7. Return { conversationId, response }
```

### From stored history to model messages

Storing messages does not give the model a memory. The server has to send them again on every call:

1. `getHistory` finds messages by `conversationId`, sorted by `createdAt` and then `_id`. The `_id` decides the order when two timestamps are equal.
2. The query uses `.lean()` and returns only `role` and `content`.
3. `buildModelMessages` puts the system prompt first, then the history, then the current prompt once.
4. `llmService` converts each entry to a LangChain message: `system` to `SystemMessage`, `user` to `HumanMessage`, `assistant` to `AIMessage`.

On a second turn the model therefore receives four messages: system prompt, first question, first answer, new question.

## Folder structure

```text
.
├── src/
│   ├── index.js          Connects to MongoDB, then starts the server
│   ├── app.js            Express app factory (the model is passed in)
│   ├── config/           MongoDB connection and Gemini model
│   ├── models/           Conversation and Message schemas
│   ├── services/         History queries, message building, model calls
│   ├── controllers/      Request handlers
│   ├── routes/           Route definitions
│   ├── middleware/       Error handling
│   ├── prompts/          Tutor system prompt
│   └── utils/            Validation, error class, trace logging
├── scripts/inspect-db.js Prints counts, indexes and one conversation
├── test/                 Unit and API tests
└── client/               React + Vite chat client
```

## Prerequisites

- Node.js 22.12 or newer
- MongoDB running locally, or a connection string to another instance
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey) (not needed for the tests)

## Setup

Run these in PowerShell from this folder.

**Backend**

```powershell
npm install
Copy-Item .env.example .env
notepad .env        # set GEMINI_API_KEY
npm run dev         # http://localhost:5013
```

`npm run dev` restarts when a file changes. `npm start` runs without watching.

**Client**, in a second terminal while the backend runs:

```powershell
cd client
npm install
npm run dev         # open the URL Vite prints, usually http://localhost:5173
```

Vite forwards `/api` requests to `http://localhost:5013`. If you change `PORT`, change the proxy target in `client/vite.config.js` too.

### Environment variables

| Variable | Required | Value in `.env.example` | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Yes | placeholder | Gemini API key |
| `MONGODB_URI` | Yes | `mongodb://127.0.0.1:27017/tutor_memory` | Database connection string |
| `GEMINI_MODEL` | No | `gemini-2.5-flash` | Model name; this is also the default |
| `PORT` | No | `5013` | API port; this is also the default |
| `TRACE_MODEL_INPUT` | No | `true` | When `true`, logs a short preview of each message sent to the model. Off if unset |

The server exits with an error if a required variable is missing, MongoDB is unreachable or the port is in use. `.env` is ignored by Git.

The tests also read an optional `MONGODB_URI_TEST`, which defaults to `mongodb://127.0.0.1:27017/tutor_memory_test`.

## Data model

**`conversations`**: one document per conversation

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | String | The conversation ID sent by the client |
| `title` | String | First prompt, cut to 100 characters. Set with `$setOnInsert`, so later turns keep it |
| `createdAt`, `updatedAt` | Date | `updatedAt` moves on every saved turn |

**`messages`**: one document per message

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Breaks ties between equal timestamps |
| `conversationId` | String | Refers to `conversations._id`. MongoDB does not enforce this as a foreign key |
| `role` | String | `user` or `assistant` |
| `content` | String | Up to 50,000 characters |
| `createdAt`, `updatedAt` | Date | |

**Index on `messages`:** `{ conversationId: 1, createdAt: 1, _id: 1 }`. It matches the history query: filter by conversation, then sort by time and `_id`.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/tutor/chat` | Send a prompt and save the turn |
| GET | `/api/conversations` | List the 100 most recently updated conversations |
| GET | `/api/conversations/:id/messages` | Get one conversation's messages, oldest first |
| GET | `/api/health` | Check that the server is running (does not check MongoDB) |

A conversation ID is 1 to 100 letters, digits, hyphens or underscores. A prompt is 1 to 4,000 characters after trimming. The first successful turn with a new ID creates the conversation.

The model text below is illustrative.

### `POST /api/tutor/chat`

```json
{ "conversationId": "chat-A", "prompt": "My preferred language is JavaScript." }
```

```json
{ "conversationId": "chat-A", "response": "Great, I will use JavaScript in my examples." }
```

### `GET /api/conversations`

```json
[
  {
    "id": "chat-A",
    "title": "My preferred language is JavaScript.",
    "updatedAt": "2026-01-01T10:00:00.000Z"
  }
]
```

### `GET /api/conversations/chat-A/messages`

```json
{
  "conversationId": "chat-A",
  "messages": [
    { "role": "user", "content": "My preferred language is JavaScript." },
    { "role": "assistant", "content": "Great, I will use JavaScript in my examples." }
  ]
}
```

### Errors

Every error has the same shape:

```json
{ "error": "Conversation not found." }
```

| Status | When |
| --- | --- |
| 400 | Invalid conversation ID, blank or too long prompt, or malformed JSON |
| 404 | Unknown conversation in the messages endpoint, or unknown route |
| 413 | Request body over 20 KB |
| 502 | Gemini failed or returned an empty answer. Nothing is written |
| 500 | A database read or write failed |

If MongoDB goes down while the server is running, requests wait a few seconds for it to come back before returning 500.

## Restart demo

With the backend running, define a helper in another PowerShell window:

```powershell
function Send-Chat($Id, $Prompt) {
  $body = @{ conversationId = $Id; prompt = $Prompt } | ConvertTo-Json
  Invoke-RestMethod http://localhost:5013/api/tutor/chat -Method Post -ContentType "application/json" -Body $body
}
```

1. Run `Send-Chat chat-A "My preferred language is JavaScript."`
2. Stop the backend with Ctrl+C, then start it again with `npm run dev`.
3. Run `Send-Chat chat-A "Which language do I prefer?"`. With tracing on, the server log shows four messages sent to the model, including the one from before the restart.
4. Run `Send-Chat chat-B "Which language do I prefer?"`. The log shows only two messages: the system prompt and this question.

To read the saved messages:

```powershell
Invoke-RestMethod http://localhost:5013/api/conversations/chat-A/messages | ConvertTo-Json -Depth 5
```

## Inspecting the database

```powershell
npm run inspect-db             # document counts and message indexes
npm run inspect-db -- chat-A   # the same, plus one conversation in order
```

Or, if `mongosh` is installed:

```powershell
mongosh tutor_memory --eval "db.messages.find({ conversationId: 'chat-A' }).sort({ createdAt: 1, _id: 1 })"
```

## Tests

```powershell
npm test
```

There are 13 tests. They need MongoDB but no API key, because a fake model replaces Gemini. They use the `tutor_memory_test` database and **drop it when they finish**, so never point `MONGODB_URI_TEST` at data you want to keep.

They cover:

- Document counts after the first and second turn, the title being kept and `updatedAt` moving
- The exact messages sent to the model, and isolation between conversations
- History being read back by a new app instance
- List order, message order and the `_id` tie-breaker
- Title truncation and responses to invalid, malformed and oversized requests
- A provider failure returning 502 and writing nothing
- A failed write and an unavailable database both returning 500

The client has no automated tests. Check it with `npm run lint` and `npm run build` inside `client/`.

## Limitations

- **IDs are not authentication.** Anyone who can reach the API can list every conversation and read or continue it. Use it locally with synthetic data only.
- **Saving a turn is not atomic.** The conversation is written before its messages, without a transaction. If the second write fails, the request returns 500 but the conversation may appear in the list without that turn.
- **Concurrent turns are not coordinated.** Two requests on the same ID at the same time can load the same history, so neither answer takes the other into account. Turns are stored in the order they finish.
- **History is unbounded.** Every stored message is sent on every call, so long conversations cost more and can eventually exceed the model's context limit.
