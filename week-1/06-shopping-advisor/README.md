# AI Shopping Advisor and Market Comparison Agent

An Express and LangChain API that answers shopping questions using a small internal product catalogue. The agent uses the catalogue tools for store facts (price and stock) and Tavily only when a current market comparison or other external research is needed.

## Prerequisites

- Node.js 20 or later
- A Google Gemini API key
- A Tavily API key for external market comparisons (optional for catalogue-only questions)

## Setup

Install the dependencies and create a local environment file:

```powershell
npm install
Copy-Item .env.example .env
```

Set the following values in `.env`:

```dotenv
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.0-flash
TAVILY_API_KEY=your_tavily_api_key
PORT=3006
```

`PORT` is optional and defaults to `3006`. `TAVILY_API_KEY` is required only when the agent must perform external market research. Keep `.env` private; it contains credentials.

## Run

Start the API:

```powershell
npm start
```

The server listens at `http://localhost:3006` by default.

Run the automated test suite:

```powershell
npm test
```

The suite includes five separate HTTP requests that verify invalid-prompt handling, along with catalogue unit tests for lookup, filtering, RAM requirements, and stock availability.

## API

### `POST /shopping/chat`

Submit a shopping request to the agent.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `prompt` | string | Yes | A non-empty shopping question or comparison request. |

Example request:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3006/shopping/chat `
  -ContentType 'application/json' `
  -Body '{"prompt":"Recommend a 16GB laptop under 60000"}'
```

Successful response (`200 OK`):

```json
{
  "response": "...agent answer..."
}
```

Error responses:

| Status | Body | When it occurs |
| --- | --- | --- |
| `400` | `{ "error": "prompt must be a non-empty string." }` | `prompt` is missing, blank, or not a string. |
| `502` | `{ "error": "AI service is unavailable." }` | The model returns no answer or an AI/provider request fails. |

## Agent tools and terminal evidence

The agent has three internal tools: `search_product`, `filter_products`, and `check_stock`. Their calls are logged by the server, so a request that makes the agent query the catalogue provides terminal evidence of actual tool execution. For example, send the request above and watch the terminal running `npm start` for output in this format:

```text
TOOL filter_products: { category: 'laptop', maxPrice: 60000, minRamGB: 16 }
```

The exact tool and arguments depend on the model's plan. Store facts come from these tools; external comparisons use Tavily and the answer should include the retrieved source links. Products with zero stock are not recommended as immediately purchasable.
