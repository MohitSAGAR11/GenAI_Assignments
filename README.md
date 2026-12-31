# GenAI Assignments

Twelve small AI applications built with JavaScript, Express, LangChain and Google Gemini. They start with single-call APIs, move on to full MERN apps, and finish with chat apps that manage their own conversation memory.

Each project is self-contained, with its own dependencies, tests and README.

## Projects

### Week 1: Gemini APIs, agents and tools

Backend-only Express APIs.

| Project | What it does | Endpoint | Port |
| --- | --- | --- | --- |
| [01 Customer Support](week-1/01-customer-support/) | Drafts support replies grounded in a policy | `POST /support/reply` | 3001 |
| [02 Interview Evaluator](week-1/02-interview-evaluator/) | Gives structured feedback on interview answers | `POST /interview/evaluate` | 3002 |
| [03 Career Research](week-1/03-career-research/) | Compares a profile with current role requirements using web search | `POST /career/analyze` | 3003 |
| [04 University Helpdesk](week-1/04-university-helpdesk/) | Answers policy questions through a custom tool | `POST /helpdesk/chat` | 3004 |
| [05 Expense Assistant](week-1/05-expense-assistant/) | Calculates expense totals in code and adds budget guidance | `POST /expenses/chat` | 3005 |
| [06 Shopping Advisor](week-1/06-shopping-advisor/) | Recommends products from a catalogue, with optional market comparison | `POST /shopping/chat` | 3006 |

### Week 2: AI inside MERN applications

React + Express + MongoDB. See the [week 2 brief](week-2/README.md).

| Project | What it does | API port |
| --- | --- | --- |
| [01 Personalized Study Plan](week-2/01-personalized-study-plan/) | Previews a day-wise plan for a saved goal and stores it only after the student confirms | 5001 |
| [02 AI Interview Preparation](week-2/02-ai-interview-preparation/) | Generates questions for a saved profile, evaluates answers and keeps the feedback | 5002 |
| [03 AI Project Reviewer](week-2/03-ai-project-reviewer/) | Drafts rubric-based reviews that an instructor edits and approves | 5003 |

### Week 3: Conversation memory

Memory is implemented by hand, without a memory library. See the [week 3 brief](week-3/README.md).

| Project | What it does | Memory lives in | API port |
| --- | --- | --- | --- |
| [01 Memory-Enabled Tutor](week-3/01-memory-enabled-tutor/) | Shows the same tutor with no memory, one shared array, and a Map per conversation | Server RAM | 5011 |
| [02 Multi-Chat Frontend](week-3/02-multi-chat-frontend/) | React chat UI with several separate conversations | Server RAM | 5012 |
| [03 Persistent Conversation Memory](week-3/03-persistent-conversation-memory/) | Stores conversations so they survive a server restart or browser refresh | MongoDB | 5013 |

## Requirements

- **Node.js 24.15 or newer** (22.22.2+ on the 22 line also works)
- **A Gemini API key** from [Google AI Studio](https://aistudio.google.com/)
- **MongoDB** on `127.0.0.1:27017`, or an Atlas connection string: all of week 2, and week 3 project 03
- **A Tavily API key** for the web search in week 1 projects 03 and 06

## Running a project

The projects use one of three layouts:

| Layout | Projects | Where to run commands |
| --- | --- | --- |
| Backend only | Week 1, week 3 project 01 | Project folder |
| Backend and React client | Week 2, week 3 project 02 | `server/` and `client/` |
| Backend at the root, React client | Week 3 project 03 | Project folder and `client/` |

For example, to run the study plan app:

```powershell
# Terminal 1: API
cd week-2/01-personalized-study-plan/server
npm install
Copy-Item .env.example .env    # then add your GEMINI_API_KEY
npm run dev

# Terminal 2: React client
cd week-2/01-personalized-study-plan/client
npm install
npm run dev                    # open the URL Vite prints
```

Each project's README has its exact setup steps, environment variables and API reference.

## Tests

Run `npm test` in the folder that contains the backend's `package.json`. Tests use Node's built-in test runner.

- **Weeks 2 and 3** use a fake model, so they need no API key and make no Gemini calls. Projects that use MongoDB need it running, and use a separate `_test` database.
- **Week 1** checks request validation and the deterministic helper functions.

## How the week 2 and 3 apps are designed

- **Code enforces the rules.** Dates, limits, IDs and approval states are checked in JavaScript. The model only writes text.
- **Validate first.** Invalid requests are rejected before the model is called.
- **Save only on success.** A failed or empty model response returns `502` and writes nothing.
- **Treat stored text as data.** User content is kept separate from the system instructions in every prompt.
- **Test without the model.** The model is injected into the app, so tests can swap in a fake.

## Scope

These are local, single-user learning projects with no login or authorization, so don't deploy them publicly. Use synthetic data only, and keep API keys in `.env`, which git ignores.
