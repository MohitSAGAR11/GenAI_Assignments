# Memory-Enabled Coding Tutor

A coding tutor API built with Express and LangChain (Google Gemini). It can answer follow-ups such as "simplify the previous example" because the application stores the conversation and sends it back to the model on every call.

The model itself remembers nothing between calls. To make that visible, the server can run with three interchangeable memory implementations, selected by one environment variable.

Backend only. There is no database: history lives in the server's memory.

## The three memory stages

| `MEMORY_MODE` | What is stored | Result |
| --- | --- | --- |
| `stateless` | Nothing | Follow-ups fail: the model sees only the current prompt |
| `array` | One array shared by every conversation | Follow-ups work, but chat B's messages leak into chat A |
| `map` (default) | A `Map` from conversation ID to its own array | Follow-ups work and conversations stay separate |

`array` is deliberately unsafe and exists only for the demonstration.

### What the model receives in each stage

The same three requests were sent in each mode:

1. `chat-A`: "My preferred language is JavaScript."
2. `chat-B`: "My preferred language is Python."
3. `chat-A`: "Which language do I prefer?"

Below is the server's trace for request 3. This is real output from this code, but the replies come from a **fake model**, not Gemini. The trace shortens long messages to 70 characters.

**Stateless:** the earlier message is missing, so the question cannot be answered.

```text
[trace] stateless memory · conversation chat-A → 2 message(s) sent to the model
   1. system    You are CodeMentor, a patient programming tutor for beginner and inter…
   2. user      Which language do I prefer?
```

**Array:** chat B's message (line 4) is sent as part of chat A.

```text
[trace] array memory · conversation chat-A → 6 message(s) sent to the model
   1. system    You are CodeMentor, a patient programming tutor for beginner and inter…
   2. user      My preferred language is JavaScript.
   3. assistant (fake reply 1)
   4. user      My preferred language is Python.
   5. assistant (fake reply 2)
   6. user      Which language do I prefer?
```

**Map:** only chat A's own history is sent.

```text
[trace] map memory · conversation chat-A → 4 message(s) sent to the model
   1. system    You are CodeMentor, a patient programming tutor for beginner and inter…
   2. user      My preferred language is JavaScript.
   3. assistant (fake reply 1)
   4. user      Which language do I prefer?
```

## How a request is handled

1. Validate `conversationId` and `prompt`.
2. Read the stored history for that ID. An unseen ID has an empty history.
3. Build the model input in chronological order: system prompt, stored user and assistant messages, then the current prompt.
4. Call Gemini through LangChain (`SystemMessage`, `HumanMessage`, `AIMessage`).
5. If the answer is not empty, store the prompt and the answer together, then respond.

The current prompt is not stored until step 5, so it appears only once in the model input. If the model fails or returns an empty answer, the API responds with 502 and the history stays as it was.

## Setup

You need Node.js 22 or later and a Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey).

```powershell
npm install
Copy-Item .env.example .env
notepad .env        # set GEMINI_API_KEY
npm run dev         # restarts on code changes; use "npm start" for a plain run
```

The server prints `Tutor API on http://localhost:5011 (memory: map)`.

### Environment variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Yes | none | Gemini API key. The server does not start without it |
| `GEMINI_MODEL` | No | `gemini-2.5-flash` | Gemini model name |
| `PORT` | No | `5011` | HTTP port |
| `MEMORY_MODE` | No | `map` | `stateless`, `array` or `map`. Any other value stops startup |
| `TRACE_MODEL_INPUT` | No | off | `true` prints a preview of every message sent to the model |

The trace prints conversation content, so turn it on only with made-up data. It never prints the API key. `.env` is ignored by Git.

## API

### `POST /api/tutor/chat`

```json
{ "conversationId": "chat-1", "prompt": "I am a beginner learning closures. Explain with a small example." }
```

Response `200`:

```json
{ "conversationId": "chat-1", "response": "A closure is a function that..." }
```

- `conversationId`: 1 to 100 letters, digits, hyphens or underscores. The client chooses it.
- `prompt`: 1 to 4000 characters after trimming.

### `DELETE /api/tutor/conversations/:id`

Clears one conversation and returns `204` with no body, even if the ID was never used. Using the ID again starts an empty history. In `array` mode this clears everyone's history, which is another reason that mode is unsafe.

### `GET /api/health`

Returns `{ "status": "ok", "memoryMode": "map" }`.

### Errors

Errors have the form `{ "error": "message" }`.

| Status | When |
| --- | --- |
| 400 | Missing or invalid ID, missing, blank or too long prompt, malformed JSON or URL |
| 404 | Unknown route |
| 413 | Request body over 20 KB |
| 500 | Unexpected server error |
| 502 | Gemini failed or returned an empty answer. History is unchanged |

## Demo

Paste these helpers into a second PowerShell window:

```powershell
function Send-Chat($Id, $Prompt) {
  $body = @{ conversationId = $Id; prompt = $Prompt } | ConvertTo-Json
  try {
    $r = Invoke-WebRequest -Uri http://localhost:5011/api/tutor/chat -Method POST -ContentType "application/json" -Body $body -UseBasicParsing
    "$($r.StatusCode) $($r.Content)"
  } catch { "$([int]$_.Exception.Response.StatusCode) $($_.ErrorDetails.Message)" }
}
function Clear-Chat($Id) {
  (Invoke-WebRequest -Uri "http://localhost:5011/api/tutor/conversations/$Id" -Method DELETE -UseBasicParsing).StatusCode
}
```

For each stage, stop the server with Ctrl+C and start it again in the first window with the command shown. Variables set this way override `.env` for that window. Watch the trace in the server window: the message counts below are exact, while Gemini's wording will vary.

### Stage 1: stateless

```powershell
$env:TRACE_MODEL_INPUT = "true"; $env:MEMORY_MODE = "stateless"; npm run dev
```

```powershell
Send-Chat chat-1 "My preferred language is JavaScript."
Send-Chat chat-1 "Which language do I prefer?"
```

Both calls send 2 messages. The second answer should say the tutor does not have that information.

### Stage 2: shared array

```powershell
$env:TRACE_MODEL_INPUT = "true"; $env:MEMORY_MODE = "array"; npm run dev
```

```powershell
Send-Chat chat-A "My preferred language is JavaScript."
Send-Chat chat-B "My preferred language is Python."
Send-Chat chat-A "Which language do I prefer?"
```

The last call sends 6 messages, including chat B's Python message.

### Stage 3: Map

```powershell
$env:TRACE_MODEL_INPUT = "true"; $env:MEMORY_MODE = "map"; npm run dev
```

Run these in order:

| Step | Command | What to look for |
| --- | --- | --- |
| 1 | `Send-Chat chat-A "My preferred language is JavaScript."` | 2 messages |
| 2 | `Send-Chat chat-B "My preferred language is Python."` | 2 messages, nothing from chat A |
| 3 | `Send-Chat chat-A "Which language do I prefer?"` | 4 messages; the answer should be JavaScript |
| 4 | `Send-Chat chat-B "Which language do I prefer?"` | 4 messages; the answer should be Python |
| 5 | `Send-Chat chat-A "Explain closures with a small example."` | 6 messages |
| 6 | `Send-Chat chat-A "Simplify the previous example."` | 8 messages, including the previous answer |
| 7 | `Clear-Chat chat-A` | `204` |
| 8 | `Send-Chat chat-A "Which language do I prefer?"` | 2 messages: chat A starts empty |
| 9 | `Send-Chat chat-B "Which language do I prefer?"` | 6 messages: chat B is unaffected |
| 10 | `Send-Chat "" "Hi"` and `Send-Chat chat-B "  "` | `400` for both |
| 11 | Disconnect from the internet, then `Send-Chat chat-B "Hello"` | `502` |
| 12 | Reconnect, then `Send-Chat chat-B "Which language do I prefer?"` | 8 messages: the failed "Hello" was not stored |
| 13 | Restart the server, then `Send-Chat chat-B "Which language do I prefer?"` | 2 messages: the history is gone |

To return to the values in `.env`, run `Remove-Item Env:MEMORY_MODE, Env:TRACE_MODEL_INPUT`.

## Tests

```powershell
npm test
```

There are 21 tests, written with Node's built-in test runner. They use a fake model, so they need no API key or network access.

| File | Tests | Covers |
| --- | --- | --- |
| `test/memory.test.js` | 7 | Each memory store on its own: order, isolation, clearing, copies, unknown modes |
| `test/stages.test.js` | 3 | The exact model input in each mode for the three requests shown above |
| `test/tutor.api.test.js` | 9 | The HTTP API: follow-ups, isolation, clearing, 400, 413 and 502 responses, unchanged history after a failure |
| `test/startup.test.js` | 2 | Clear startup errors for a missing API key and a port already in use |

The tests check what is sent to the model, not the quality of Gemini's answers.

## Project structure

```text
src/
  index.js                     Reads the environment and starts the server
  app.js                       Builds the Express app from a model service and a memory store
  config/llm.js                Creates the Gemini chat model
  prompts/tutorPrompt.js       System prompt
  routes/tutorRoutes.js        Routes
  controllers/tutorController.js   Chat and clear handlers
  services/
    llmService.js              Calls the model; turns failures and empty answers into 502
    messageBuilder.js          Puts system prompt, history and current prompt in order
    memory/
      index.js                 Picks the store for MEMORY_MODE
      statelessMemory.js       Stage 1
      arrayMemory.js           Stage 2
      mapMemory.js             Stage 3
  middleware/errorHandler.js   404 and error responses
  utils/                       Validation, error class, trace output
test/                          Automated tests
```

## Limitations

- **History is lost on restart.** It exists only in this process's RAM, so a crash or restart erases it and several server instances would not share it.
- **A conversation ID is not authentication.** Anyone who knows or guesses an ID can continue, query or clear that conversation. A real service would need to log users in and check who owns each conversation.
- **History is unbounded.** Every turn is kept and sent again, so token cost and memory use keep growing until the model's context limit is reached. Nothing is trimmed, summarised or expired.
- **Simultaneous turns can miss each other.** Two requests sent at once with the same ID both read the history before either is stored, so neither sees the other. They are stored in the order they finish.
- **There is no rate limiting.** Add it, along with authentication, before exposing the API publicly.
