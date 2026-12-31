# AI Interview Preparation Workspace

A MERN app for practising technical interviews. You save a profile (role, experience level, topics), Gemini writes a question set for it, and you submit an answer to get feedback against a rubric. Question sets and feedback are stored in MongoDB.

Week 2, Assignment 02.

## Features

- Create and list interview profiles: role, Beginner/Intermediate/Advanced, 1 to 15 topics.
- Generate 1 to 10 questions for a saved profile, shown as plain text.
- Get feedback on an answer: verdict, correctness, missing concepts, reasoning quality and one concrete improvement.
- Choose a **conceptual** or **coding** rubric, each with its own criteria.
- Reopen past feedback by profile, including after a page refresh. The Practice page also reloads the profile's latest question set.

## How it works

```mermaid
flowchart LR
  UI[React client] -->|/api via Vite proxy| C[Express controller]
  C --> V[Validate input]
  V --> P[(Load profile from MongoDB)]
  P --> S[Prompt + LLM service]
  S --> G[Gemini via LangChain]
  G --> D[(Save result)]
  D --> UI
```

For `POST /api/practice/generate` and `POST /api/practice/review`:

1. The controller validates the body. Bad input returns 400.
2. It loads the profile from MongoDB. An unknown profile returns 404. The model has not been called yet.
3. A prompt module builds the user message from the saved profile and the request.
4. `llmService` sends one system message and one user message, then extracts the text. A provider error, empty text or text over 20,000 characters returns 502.
5. Only then is the document saved and returned with 201.

## Folder structure

```text
02-ai-interview-preparation/
├── client/
│   └── src/
│       ├── pages/            ProfilesPage, PracticePage, HistoryPage
│       ├── components/       ProfileSelect
│       ├── api.js            fetch wrapper that surfaces API errors
│       └── App.jsx           tabs and profile loading
└── server/
    ├── scripts/seed.js       sample profiles
    ├── src/
    │   ├── config/           MongoDB connection, Gemini model
    │   ├── controllers/      request handling
    │   ├── middleware/       error-to-status mapping
    │   ├── models/           InterviewProfile, PracticeSet, AnswerReview
    │   ├── prompts/          interviewer and evaluator prompts, rubrics
    │   ├── routes/
    │   ├── services/         LLM call, question generation, evaluation, profile lookup
    │   ├── utils/            validators, errors, limits, prompt safety
    │   ├── app.js            Express app factory
    │   └── index.js          entry point
    └── test/
```

## Prerequisites

- Node.js 20.19+, or 22.12+ on the 22 line and later
- MongoDB running locally, or a connection string to a hosted instance
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

## Setup (PowerShell)

Start the API from the project root:

```powershell
cd server
npm install
Copy-Item .env.example .env
notepad .env          # set GEMINI_API_KEY; change MONGODB_URI if needed
npm run seed          # optional: adds four sample profiles
npm run dev           # http://localhost:5002
```

Start the client in a second terminal, also from the project root:

```powershell
cd client
npm install
npm run dev           # http://localhost:5173
```

Open http://localhost:5173. Vite forwards `/api` to port 5002, so if you change `PORT`, change `client/vite.config.js` too.

The seed is safe to run again. It reuses matching profiles and deletes nothing.

### Environment variables (`server/.env`)

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Yes | – | Gemini key. The server will not start without it. |
| `GEMINI_MODEL` | No | `gemini-2.5-flash` | Model name |
| `MONGODB_URI` | Yes | – | Connection string. `.env.example` uses the local `interview_prep` database. |
| `PORT` | No | `5002` | API port |
| `MONGODB_URI_TEST` | No | `mongodb://127.0.0.1:27017/interview_prep_test` | Database for `npm test`. **It is dropped after the tests**, so never point it at real data. |

`.env` is git-ignored.

## Data model

| Collection | Fields |
| --- | --- |
| InterviewProfile | `role` (2–100 chars), `experienceLevel` (Beginner, Intermediate, Advanced), `topics` (1–15 strings, up to 60 chars each) |
| PracticeSet | `profileId`, `questionCount` (1–10), `questionsText` |
| AnswerReview | `profileId`, `question` (up to 1,000 chars), `answer` (up to 5,000 chars), `rubricType` (`conceptual` or `coding`), `feedback` |

All documents also have `createdAt` and `updatedAt`. `profileId` is an indexed reference to InterviewProfile.

## API

| Method | Path | Body | Success | Specific errors |
| --- | --- | --- | --- | --- |
| POST | `/api/profiles` | `{ role, experienceLevel, topics }` | 201, profile | 400 |
| GET | `/api/profiles` | – | 200, newest 100 | – |
| GET | `/api/profiles/:id/reviews` | – | 200, newest 100 | 400, 404 |
| GET | `/api/profiles/:id/practice-sets` | – | 200, newest 20 | 400, 404 |
| POST | `/api/practice/generate` | `{ profileId, questionCount }` | 201, practice set | 400, 404, 502 |
| POST | `/api/practice/review` | `{ profileId, question, answer, rubricType? }` | 201, review | 400, 404, 502 |
| GET | `/api/health` | – | 200, `{ "status": "ok" }` | – |

`questionCount` must be a JSON number, not a string. `rubricType` defaults to `conceptual`.

### Example

```http
POST /api/practice/review
Content-Type: application/json

{
  "profileId": "6b35f2274425578170961ba8",
  "question": "Explain closures",
  "answer": "A closure is a function that remembers variables from its outer scope.",
  "rubricType": "conceptual"
}
```

Response `201` (the feedback text is illustrative):

```json
{
  "profileId": "6b35f2274425578170961ba8",
  "question": "Explain closures",
  "answer": "A closure is a function that remembers variables from its outer scope.",
  "rubricType": "conceptual",
  "feedback": "Verdict: Partially correct\nCorrectness: ...\nMissing concepts: ...\nReasoning quality: ...\nOne concrete improvement: ...",
  "_id": "6b35f2334d8c8cb3a2562be8",
  "createdAt": "2026-12-31T06:12:03.368Z",
  "updatedAt": "2026-12-31T06:12:03.368Z",
  "__v": 0
}
```

### Errors

Every API error has the shape `{ "error": "message" }`.

| Status | Meaning | Example message |
| --- | --- | --- |
| 400 | Invalid input, id or JSON | `questionCount must be a whole number from 1 to 10.` |
| 404 | Unknown profile or route | `Interview profile not found.` |
| 413 | Body over 50 KB | `Request body is too large.` |
| 502 | Gemini failed, or its text was empty or too long | `The AI service is unavailable. Please try again.` |
| 500 | Database or unexpected error | `A database or server error occurred. Please try again.` |

Provider and database error details are logged on the server and not sent to the client.

## What the model does and what the code enforces

| The model is asked to | The code guarantees |
| --- | --- |
| Write questions that fit the role, topics and level | Prompts use the saved profile, not profile details sent by the client |
| Return exactly the requested number of questions | The requested number is a whole number from 1 to 10 |
| Judge the answer against the rubric without rewarding length | The chosen rubric is always sent, and the evaluator has its own system prompt |
| Ignore instructions hidden in answers or profile fields | That text goes inside tagged data blocks, and attempts to forge the tags are neutralised |
| Follow the five-part feedback format | Failed, empty or overlong output is never saved |

The left column is prompt guidance, so results can vary. The code does not count the questions or check the verdict. Tag handling makes prompt injection harder but cannot rule it out.

## Saved reviews are not chatbot memory

Saving a review stores a record for the **candidate** to read later. Chatbot memory means sending earlier messages back to the **model** so they influence its next reply.

This app only does the first. Each model call contains one system prompt, the saved profile and the current request. Earlier questions, answers and reviews are never included, so an old review cannot affect a new one.

## Tests

With MongoDB running:

```powershell
cd server
npm test
```

There are 19 tests. They use a fake model, so they need no API key and make no Gemini calls.

| File | Tests | Covers |
| --- | --- | --- |
| `interview.api.test.js` | 12 | Creating and listing profiles, validation, saving and listing results, no model call on 400/404, nothing saved on 502, 413 and 500 handling |
| `prompts.test.js` | 5 | Separate system prompts, profile and count in the prompt, injection handling, distinct rubrics |
| `scripts.test.js` | 2 | Seeding twice is safe; the server exits with an error if its port is in use |

The client has no automated tests. Check it with `npm run lint` and `npm run build` in `client/`.

## Design decisions and limitations

- **Feedback is plain text.** It is easy to read and store, but verdicts cannot be filtered or charted without parsing.
- **The model is injected into the app.** `createApp({ llm })` lets tests swap Gemini for a fake.
- **Answer quality is not tested automatically.** Difficulty by level, verdict accuracy and resistance to injected instructions depend on Gemini and need manual checks with a real key.
- **No accounts or rate limiting.** Anyone who can reach the API can read all data and use the Gemini quota. Run it locally only.
- **No app-level timeout on Gemini calls.** LangChain is set to retry a failed call at most once, but a stalled call keeps the request waiting.
- **Profiles cannot be edited or deleted**, and lists have no paging beyond the limits above.
- **Questions are copied by hand** from the generated set into the answer form.
