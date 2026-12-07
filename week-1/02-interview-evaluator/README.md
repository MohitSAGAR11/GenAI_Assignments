# AI Interview Feedback System

Gemini/LangChain endpoint for structured technical-interview feedback.

## Run

```powershell
npm install
Copy-Item .env.example .env
npm start
```

Set `GEMINI_API_KEY`, `GEMINI_MODEL`, and `PORT` in `.env`.

## Tests

Run `node --test test/*.test.js`. Five malformed API payloads verify HTTP 400 validation.

## API

`POST /interview/evaluate` expects non-empty `topic`, `difficulty`, `question`, and `candidateAnswer` strings. It returns `{ "response": "..." }`; invalid input is HTTP 400 and a failed/empty model response is HTTP 502.

