# Build-

A research agent with a bounded loop. You ask a question. The agent picks one
tool per step (search, read a page, save a note, finish), runs it, and saves
the run to disk after every step. A step cap of 12 stops a loop that will not
finish. A saved run can be resumed after a server stop.

Read [AGENTS.md](AGENTS.md) before you change code. It holds the rules for this project.

## Run it

```bash
npm install
npm start
```

Open http://localhost:3000.

```bash
npm test
```

The test starts the server on port 3199 with a temporary data folder.

## Environment

| Name | Use | Default |
| --- | --- | --- |
| `PORT` | HTTP port | `3000` |
| `DATA_DIR` | Folder for saved runs | `data/` |
| `OPENROUTER_API_KEY` | Model key (phase 2) | not set |
| `OPENROUTER_MODEL` | Model name (phase 2) | not set |
| `TAVILY_API_KEY` | Web search key (phase 2) | not set |

No secret goes in the repo. Keep keys in the host settings, not in `.env` files you commit.

## Phase 1 status

The loop, saved run state, trace and resume work now. The model policy and the
two web tools are fixed and return **synthetic** results, because no key is
connected yet. Every synthetic result says so in the trace. Phase 2 adds the
real model and live search behind the same interfaces.

## API

| Method | Path | Body | Result |
| --- | --- | --- | --- |
| GET | `/api/health` | – | `{ "ok": true, "model": "...", "maxSteps": 12 }` |
| GET | `/api/runs` | – | Run summaries, newest first |
| POST | `/api/runs` | `{ "question": "Text, 8 to 1000 chars" }` | `201` and the new run, then the loop starts |
| GET | `/api/runs/:id` | – | The run with steps, notes and answer; `404` if missing |
| POST | `/api/runs/:id/resume` | – | `202` and the loop restarts; `409` if the run is not running |

A run looks like:

```json
{
  "id": "uuid",
  "question": "Text",
  "status": "running | done | stopped",
  "stopReason": "finish | max_steps | null",
  "error": null,
  "steps": [{ "n": 1, "tool": "search_web", "args": {}, "ok": true, "summary": "Text", "ms": 3 }],
  "notes": [{ "id": "1", "text": "Text", "source": "https://..." }],
  "answer": "Text or null",
  "createdAt": "ISO date",
  "updatedAt": "ISO date"
}
```

Each run is one file: `data/runs/<id>.json`.

## Layout

```
server.js            Express app, routes, static files
src/store.js         The only module that reads or writes run files
src/agent/loop.js    Bounded loop, step cap, resume, one loop per run
src/agent/llm.js     Picks the next action (fixed policy in phase 1)
src/agent/tools.js   search_web, read_page, save_note (synthetic in phase 1)
public/              HTML, CSS and browser script
test/app.test.js     Endpoint checks
```
