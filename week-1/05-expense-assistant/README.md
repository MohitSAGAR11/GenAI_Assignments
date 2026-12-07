# AI Smart Expense Assistant

An agent-backed Express API for deterministic INR expense totals and budget guidance.

## Run

```powershell
npm install
Copy-Item .env.example .env
npm start
```

Set `GEMINI_API_KEY`, `GEMINI_MODEL`, and `PORT`.

## Tests

Run `node --test test/*.test.js`. Five malformed prompt requests verify HTTP 400 validation without external model calls.

## API

`POST /expenses/chat` accepts a non-empty `prompt` and returns `{ "response": "..." }`. Invalid input returns HTTP 400; unavailable or empty AI output returns HTTP 502. Totals are calculated by JavaScript tools, not the model.

