# Personalized AI Study Plan Generator

Week 2, Assignment 01.

A learner saves a study goal (topics, deadline, hours per day, proficiency). The app asks Gemini for a day-by-day plan that fits the time available and shows it as a preview. Nothing is stored until the learner approves the draft.

**Stack:** React 19 + Vite, Express 5, MongoDB with Mongoose, LangChain with Google Gemini.

## Features

- Create and edit study goals.
- Preview a plan and regenerate it as often as needed. Neither action writes to the database.
- Edit the draft, then save it. Saving does not call the model again.
- Day count and hour budget are calculated in JavaScript, not by the model.
- Goals with a past deadline, or needing more than 30 days, are rejected before any model call.
- If the goal was edited after the preview, saving is refused and a new preview is required.
- Confirming the same preview twice keeps a single saved plan.

## How it works

```text
Preview: POST /api/plans/preview
  1. Load the goal from MongoDB by ID
  2. Calculate days and hour budget; stop with 400 if the dates are not allowed
  3. Build the prompt and call Gemini through LangChain
  4. Return the plan text, goalVersion and previewId (nothing is saved)

Confirm: POST /api/plans/confirm
  1. Validate the request body and load the goal again
  2. Compare goalVersion with the goal's current updatedAt; stop with 409 if they differ
  3. Check the dates again
  4. If this previewId was already saved, return that plan
  5. Otherwise save the approved text (no model call)
```

## Folder structure

```text
01-personalized-study-plan/
├── server/
│   ├── scripts/seed.js       Synthetic goals for trying the app
│   ├── src/
│   │   ├── index.js          Connects to MongoDB, creates the model, starts the API
│   │   ├── app.js            Express app; the LLM service is passed in
│   │   ├── config/           Database connection and Gemini model
│   │   ├── controllers/      Goal and plan request handling
│   │   ├── middleware/       Error-to-HTTP-status mapping
│   │   ├── models/           StudyGoal and StudyPlan schemas
│   │   ├── prompts/          Planner system and user prompts
│   │   ├── routes/           /api/goals and /api/plans
│   │   ├── services/         llmService (generic model call), plannerService (study plans)
│   │   └── utils/            Date and budget rules, validators, AppError
│   └── test/                 Date rule tests and API tests
└── client/
    └── src/
        ├── api.js            Fetch wrapper that surfaces server error messages
        ├── App.jsx           Loads goals and switches between pages
        └── pages/            PlansPage (preview, edit, save) and GoalsPage (create, edit)
```

## Prerequisites

- Node.js 22.12 or later
- MongoDB running locally, or a MongoDB Atlas connection string
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

## Setup (PowerShell)

Run these from the project folder.

**1. Start the API**

```powershell
cd server
npm install
Copy-Item .env.example .env
notepad .env          # set GEMINI_API_KEY, and MONGODB_URI if MongoDB is not local
npm run seed          # optional: adds four sample goals
npm run dev           # http://localhost:5001
```

**2. Start the client in a second terminal**

```powershell
cd client
npm install
npm run dev           # http://localhost:5173
```

The Vite dev server forwards `/api` requests to `http://localhost:5001`. If you change `PORT`, change the proxy target in `client/vite.config.js` too.

**Sample goals.** The seed adds a React goal due in four days (5 days, 7.5 hours), a goal due today, an expired goal and one due in 45 days. The last two show the 400 errors. Running the seed again replaces these four goals and leaves other goals alone.

### Environment variables (`server/.env`)

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Yes | none | Gemini API key. The server will not start without it. |
| `MONGODB_URI` | Yes | none (`.env.example` has a local value) | MongoDB connection string |
| `GEMINI_MODEL` | No | `gemini-2.5-flash` | Gemini model name |
| `PORT` | No | `5001` | API port |

`.env` is ignored by Git. Keep real keys out of `.env.example`.

## API

| Method and path | Body | Success | Errors |
| --- | --- | --- | --- |
| `GET /api/health` | none | 200 `{ "status": "ok" }` | none |
| `GET /api/goals` | none | 200, newest 100 goals | 500 |
| `POST /api/goals` | `title`, `topics[]`, `deadline`, `hoursPerDay`, `proficiency` | 201, the goal | 400, 500 |
| `PUT /api/goals/:id` | any of the goal fields | 200, the updated goal | 400, 404, 500 |
| `POST /api/plans/preview` | `goalId` | 200, the preview (not saved) | 400, 404, 500, 502 |
| `POST /api/plans/confirm` | `goalId`, `goalVersion`, `generatedPlan`, optional `previewId` | 201, the saved plan; 200 if this preview was already saved | 400, 404, 409, 500 |
| `GET /api/plans?goalId=` | none (`goalId` is optional) | 200, newest 50 plans | 400, 500 |

Goal limits: title up to 120 characters, 1 to 20 topics of up to 80 characters each, 0.5 to 12 hours per day, and proficiency `Beginner`, `Intermediate` or `Advanced`.

### Preview

```http
POST /api/plans/preview
Content-Type: application/json

{ "goalId": "6b35f1d56784ca7f9d63c765" }
```

```json
{
  "goalId": "6b35f1d56784ca7f9d63c765",
  "days": 5,
  "availableHours": 7.5,
  "goalVersion": "2026-12-31T06:10:29.512Z",
  "previewId": "97eba94e-be27-4279-831a-25297a901613",
  "generatedPlan": "Day 1: ..."
}
```

### Confirm

Send back `goalVersion` and `previewId` from the preview, with the text the learner approved.

```http
POST /api/plans/confirm
Content-Type: application/json

{
  "goalId": "6b35f1d56784ca7f9d63c765",
  "goalVersion": "2026-12-31T06:10:29.512Z",
  "previewId": "97eba94e-be27-4279-831a-25297a901613",
  "generatedPlan": "Day 1: ..."
}
```

```json
{
  "_id": "6b35f1e8b9fa42b3c500f409",
  "goalId": "6b35f1d56784ca7f9d63c765",
  "generatedPlan": "Day 1: ...",
  "source": "ai",
  "previewId": "97eba94e-be27-4279-831a-25297a901613",
  "createdAt": "2026-12-31T06:10:48.837Z",
  "updatedAt": "2026-12-31T06:10:48.837Z",
  "__v": 0
}
```

### Errors

Every error has the same shape:

```json
{ "error": "This goal changed after the preview was generated. Generate a new preview before saving." }
```

| Status | Meaning |
| --- | --- |
| 400 | Invalid ID, JSON or field; blank plan or one over 50,000 characters; past deadline; more than 30 days |
| 404 | Goal or route not found |
| 409 | The goal changed since the preview, or the `previewId` was already used and cannot be saved again |
| 500 | Database or other unexpected error. Details are logged on the server, not returned. |
| 502 | The Gemini call failed or returned no text. Nothing is saved. |

## What the model does and what the code enforces

| Gemini | Application code |
| --- | --- |
| Writes the day-by-day text | Reads the goal from MongoDB and ignores any hours or deadline sent by the client |
| Is asked to include practice and revision | Counts UTC days, including both today and the deadline |
| Is asked to match the learner's proficiency | Calculates the hour budget (days × hours per day) |
| Is asked to stay within the daily and total time | Enforces the date rules, plan length, stale-preview check and when a plan is saved |

A prompt instruction is a request, and the model can ignore it. Rules that must always hold are therefore checked in code. The code does **not** check the time allocations inside the generated text, so the learner should review them before saving.

## Tests

```powershell
cd server
npm test
```

There are 19 tests, using Node's built-in test runner. They need a running MongoDB but no Gemini key, because the API tests use a fake model.

- **Date rules (5):** inclusive day count, deadline today, time of day ignored, past deadline, and the 30/31-day boundary.
- **API (14):** preview contents and prompt budget, no saving on preview or regenerate, no model call for rejected dates, confirm, stale goal, expired goal on confirm, duplicate confirm, invalid and unknown IDs, blank and oversized text, invalid goal fields, model failure or empty output, and database failure.

The tests use `study_plan_generator_test` on local MongoDB. Set `MONGODB_URI_TEST` to use another database, but only a disposable one: the tests **delete its data and drop it**.

The client has no automated tests. Check it with `npm run lint` and `npm run build` in `client/`.

## Design decisions

- **The goal's `updatedAt` is its version.** Any update to the goal makes earlier previews stale, with no extra version field to maintain.
- **`previewId` prevents duplicates.** A unique database index backs the check, so simultaneous requests cannot save the same preview twice.
- **The model is injected into the app.** Tests exercise the real routes and database with a fake model.
- **`source: "ai"` means the plan began as an AI draft.** The learner can edit it, and the server does not verify that the saved text matches what the model wrote.

## Limitations

- There is no login or rate limiting. Anyone who can reach the API can read and change all goals and plans, so run it locally only.
- Dates use UTC, so near midnight "today" may differ from the learner's local date.
- If midnight UTC passes between preview and confirm, the plan can still be saved while the deadline is valid, although its day count is then one too many.
- Previews exist only in the browser. Switching pages or reloading discards them.
- The app sets no timeout of its own on Gemini calls.
- Goals and saved plans cannot be deleted from the app.
