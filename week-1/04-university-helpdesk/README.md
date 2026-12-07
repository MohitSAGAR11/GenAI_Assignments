# AI University Helpdesk Agent

LangChain agent that retrieves fictional university policies through a validated custom tool.

## Run

```powershell
npm install
Copy-Item .env.example .env
npm start
```

Set `GEMINI_API_KEY`, `GEMINI_MODEL`, and `PORT`.

## Tests

Run `node --test test/*.test.js`. Tests cover five invalid requests plus policy lookup normalization and unavailable-policy behavior.

## API

`POST /helpdesk/chat` accepts `{ "prompt": "When must I pay fees?" }`. It returns `{ "response": "..." }`; blank input returns HTTP 400 and model failure returns HTTP 502. Tool executions are logged by the server.

