# Project Rules

These rules govern all work in `deekikyu-afk/Build-`. They exist so the app
reaches expert level. A rule can change, but only if the user and the agent
agree and the change is written here first.

## 0. Proposal first (most important rule)

No code is written until the user approves a proposal. This applies to every
new feature and every change to the app.

**The loop for each item of work:**

1. The user states the goal, or the agent states the goal it understood.
2. The agent writes a proposal in chat. It uses this shape:
   - **Goal** — one sentence. What the app does after this change.
   - **Options** — two or three ways to build it. For each: the plus, the
     minus, and its cost.
   - **My pick** — one option, and why it beats the others here.
   - **What changes** — files, endpoints, data shape, screens.
   - **Risks** — what can break, and what we lose if we change our mind.
   - **How we check it** — the exact calls or steps that prove it works.
   - **Size** — small, medium or large.
3. The agent stops and waits. No file is edited, no package is installed.
4. The user discusses it, changes it, or approves it.
5. Only after a clear yes does the agent write code. It builds only what the
   proposal says. If it finds a need for more, it stops and asks again.

**Small exception:** a fix that only repairs something broken (a typo, a
failed check, a broken link) may be done at once. The agent then reports what
it did.

**Record:** each approved choice goes in section 9 with the date and one line
of reason, so the plan stays clear.

## 1. Workflow

1. Follow rule 0 before any code. Work on `main`. Commit and push every
   finished change to `main`.
2. Keep commits small: one purpose per commit. Write the message in the
   imperative mood and say **why** in the body.
3. Never push broken code. A change is pushed only after it runs.
4. Pull before you start a new task of work.
5. Ask before (in the proposal): a data format change that loses data, a new paid service,
   a new runtime, or a rewrite of the stack. Do not guess.
6. Report only what was checked. Say clearly what was not checked.

## 2. Stack (locked until agreed)

- Node.js 20 or newer, ES modules (`"type": "module"`).
- Express 5 for the server.
- Plain HTML, CSS and browser JavaScript. No build step.
- Data in `data/` as JSON, through one storage module.
- No new dependency unless it replaces a lot of risky code. State the reason
  in the commit message.

## 3. Architecture

- `server.js` holds the HTTP layer only: routes, status codes, JSON shapes.
- `src/` holds logic. `src/store.js` is the **only** module that touches
  stored data. Nothing else reads or writes files.
- Validate every input at the edge, before it reaches logic. Reject bad
  input with `400` and `{ "error": "..." }`.
- Every error response uses the same shape: `{ "error": "message" }`.
- Use correct status codes: `200` read, `201` create, `204` delete, `400`
  bad input, `404` missing, `500` other.
- Cap request body size. No unhandled promise rejection.
- Keep functions small. Delete dead code. No commented-out code in `main`.

## 4. Code style

- 2 spaces, double quotes, semicolons.
- `const` by default, `let` only when the value changes.
- Named exports. One job per file.
- Clear names. No abbreviations that need a comment to explain.
- Comments say why, not what.

## 5. Security and data

- No secret in the repo. Config comes from environment variables and is
  listed in `README.md`. Never commit `.env`.
- Never build a file path from user input.
- Write in the browser with `textContent`, not `innerHTML`, for user data.
- Write data atomically: write a temp file, then rename.
- One queue for all data writes, so two requests cannot race.

## 6. Interface quality

- Every input has a label. Every control works with the keyboard.
- Visible focus ring. Text contrast meets WCAG AA.
- Works from 360px width up to a desktop screen.
- Show a clear message for loading, empty and error states.
- No layout shift when data arrives.

## 7. Definition of done

A change is done when all of these are true:

1. `npm start` runs it with no error in the log.
2. The happy path and one failure path were called and gave the right result.
3. The browser console shows no error. Say if you did not look.
4. `README.md` matches the code: commands, endpoints, env vars, layout.
5. The rules in this file are not broken by the change.

## 8. Expert level target

The final app must be:

- **Correct**: it does what it says, including bad input and empty states.
- **Simple**: a new developer understands it in ten minutes.
- **Fast**: no needless requests or data reloads.
- **Safe**: no secret leaks, no injection, no data loss.
- **Tested**: each endpoint has a check, and `npm test` runs them.
- **Documented**: `README.md` is enough to run and use the app.
- **Deployable**: one command starts it in production.

## 9. Open decisions

Record each choice here when it is made, with the date, so the plan stays clear.

- **2026-12-12 — Product goal:** a cited research agent with an eval lab. It
  shows tool use, a bounded loop, saved state and a checked result.
- **2026-12-12 — Architecture (option B):** one agent loop. The model picks one
  tool per step. Cap: 12 steps. The run is saved after every step and can resume
  from the file.
- **2026-12-12 — Data:** JSON files at `data/runs/<id>.json`, written only by
  `src/store.js`. No database yet.
- **2026-12-12 — Services:** OpenRouter for the model, Tavily for web search.
  Keys come from environment variables only.
- **2026-12-12 — Build order:** phase 1 loop and trace with a fixed policy,
  phase 2 real model and search, phase 3 report and claim check, phase 4 eval
  lab and failure log, phase 5 deploy.
- **Open — Deploy target:** not set yet.
