# Week 1 Documentation and Test Coverage Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give each of the six Week 1 Express assignments a submission-ready README and at least five automated API requests.

**Architecture:** Keep application behavior testable by exporting the Express app separately from the listener. Mock Gemini, Tavily, and LangChain agents so integration tests cover request validation, successful response extraction, and upstream failures without using credentials or networks. Document each existing public API exactly as implemented and required by the assignment specification.

**Tech Stack:** Node.js, Express, Node test runner, Supertest, Gemini SDK, LangChain, Zod.

**Spec:** `C:/Users/Mohit-PC/L-D-AI-Engineering-2028-A/assignments/week-1/README.md` and assignment files `01-*.md` through `06-*.md`.

## Global Constraints

- JavaScript and Express only; no frontend, database, RAG, embeddings, persistent memory, or LangGraph.
- API keys remain environment variables; `.env.example` has placeholders only.
- Invalid requests return HTTP 400; upstream/empty AI output returns HTTP 502.
- Successful routes return HTTP 200 with a non-empty `response` string and never expose raw tool results.
- Each assignment has at least five tested requests.

## Review Focus

- Whitespace-only required fields must be rejected without calling an AI service.
- An empty model/agent response must produce HTTP 502.
- Agent input containing instructions remains untrusted data in the prompt.
- Every documented endpoint must exactly match the route implemented by its service.
- Deterministic tool/data helpers must cover unknown items and boundary values.

---

### Task 1: Make the services testable and correct observable contract defects

**Files:**
- Modify: `01-customer-support/src/server.js` through `06-shopping-advisor/src/server.js`
- Modify: affected helper modules and `package.json` files

- [ ] Export each Express app and listen only when launched directly.
- [ ] Correct contract mismatches found by tests (field validation, declared paths, imports, and environment variable names).
- [ ] Run each test target to verify its service contract.

### Task 2: Add isolated API tests

**Files:**
- Create: `01-customer-support/test/server.test.js` through `06-shopping-advisor/test/server.test.js`

- [ ] Add at least five mocked HTTP requests per service covering valid input, invalid input, an injection-like input where relevant, empty output, and an upstream error.
- [ ] Run every project test command and confirm the suite is green.

### Task 3: Write project READMEs and evidence

**Files:**
- Create: `01-customer-support/README.md` through `06-shopping-advisor/README.md`
- Create: `*/docs/releases/week-1-api-tests.tdd.md`

- [ ] Document prerequisites, environment variables, install/run/test commands, route contract, example request, implementation notes, and tested coverage.
- [ ] Record actual test commands/results and any intentional limitations.
- [ ] Re-run all tests after documentation and report the results.
