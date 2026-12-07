# AI Career Research Assistant

Search-enabled LangChain agent that compares a student profile with current role requirements.

## Run

```powershell
npm install
Copy-Item .env.example .env
npm start
```

Configure `GEMINI_API_KEY`, `GEMINI_MODEL`, `TAVILY_API_KEY`, and `PORT`.

## Tests

Run `node --test test/*.test.js`. The suite checks five invalid student profiles, including invalid skill-array values.

## API

`POST /career/analyze` accepts `targetRole`, `currentSkills` (an array of strings), `experienceLevel`, and `location`. A success returns `{ "response": "..." }` with sourced research; invalid input is HTTP 400 and upstream failures are HTTP 502.

