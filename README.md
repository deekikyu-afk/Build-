# Build-

A small full-stack task list: an Express API with JSON file storage and a plain browser UI.

Read [AGENTS.md](AGENTS.md) before you change code. It holds the rules for this project.

## Run it

```bash
npm install
npm start
```

Open http://localhost:3000.

Set `PORT` to change the port. Set `DATA_DIR` to change where `tasks.json` is kept (default `data/`).

## API

| Method | Path | Body | Result |
| --- | --- | --- | --- |
| GET | `/api/health` | – | `{ "ok": true }` |
| GET | `/api/tasks` | – | Array of tasks |
| POST | `/api/tasks` | `{ "title": "Text" }` | `201` and the new task |
| PATCH | `/api/tasks/:id` | `{ "title"?: "Text", "done"?: true }` | The task, or `404` |
| DELETE | `/api/tasks/:id` | – | `204`, or `404` |

A task looks like:

```json
{ "id": "uuid", "title": "Text", "done": false, "createdAt": "ISO date" }
```

## Layout

```
server.js        Express app, routes, static files
src/store.js     Read and write data/tasks.json
public/          HTML, CSS and browser script
```
