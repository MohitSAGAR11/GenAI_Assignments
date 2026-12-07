# AI Customer Support Assistant

This Express API creates policy-grounded customer-support reply drafts with Gemini.

## Setup

```powershell
npm install
Copy-Item .env.example .env
npm start
```

Set `GEMINI_API_KEY`, `GEMINI_MODEL`, and optionally `PORT` in `.env`.

## Tests

Run `node --test test/*.test.js`. The API suite sends five malformed requests and verifies that validation returns HTTP 400 without an AI call.

## API

`POST /support/reply`

```json
{"customerName":"Rahul","complaint":"I received a damaged product.","tone":"professional"}
```

The response is `{ "response": "..." }`. `tone` must be `professional`, `friendly`, or `apologetic`; malformed requests receive HTTP 400 and unavailable/empty AI responses receive HTTP 502.
