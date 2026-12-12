import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as store from "./src/store.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

const app = express();
app.use(express.json({ limit: "32kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

app.get("/api/tasks", async (req, res, next) => {
  try {
    res.json(await store.list());
  } catch (err) {
    next(err);
  }
});

app.post("/api/tasks", async (req, res, next) => {
  try {
    const title = String(req.body?.title ?? "").trim();
    if (!title) {
      return res.status(400).json({ error: "title is required" });
    }
    res.status(201).json(await store.create(title));
  } catch (err) {
    next(err);
  }
});

app.patch("/api/tasks/:id", async (req, res, next) => {
  try {
    const patch = {};
    if (req.body?.title !== undefined) {
      const title = String(req.body.title).trim();
      if (!title) {
        return res.status(400).json({ error: "title cannot be empty" });
      }
      patch.title = title;
    }
    if (req.body?.done !== undefined) {
      patch.done = Boolean(req.body.done);
    }
    const task = await store.update(req.params.id, patch);
    if (!task) {
      return res.status(404).json({ error: "task not found" });
    }
    res.json(task);
  } catch (err) {
    next(err);
  }
});

app.delete("/api/tasks/:id", async (req, res, next) => {
  try {
    const removed = await store.remove(req.params.id);
    if (!removed) {
      return res.status(404).json({ error: "task not found" });
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

app.use("/api", (req, res) => {
  res.status(404).json({ error: "not found" });
});

app.use((err, req, res, next) => {
  // Express sets a status for known cases, for example 413 for a big body
  // and 400 for broken JSON. Keep it. Use 500 only for unknown errors.
  const status = Number(err.status || err.statusCode) || 500;
  if (status >= 500) console.error(err);
  const message = status >= 500 ? "server error" : err.message;
  res.status(status).json({ error: message });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Listening on http://localhost:${PORT}`);
});
