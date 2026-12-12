import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as store from "./src/store.js";
import * as loop from "./src/agent/loop.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

const app = express();
app.use(express.json({ limit: "32kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (req, res) => {
  res.json({ ok: true, model: process.env.OPENROUTER_MODEL || "fixed-policy", maxSteps: loop.MAX_STEPS });
});

app.get("/api/runs", async (req, res, next) => {
  try {
    res.json(await store.listRuns());
  } catch (err) {
    next(err);
  }
});

app.post("/api/runs", async (req, res, next) => {
  try {
    const question = String(req.body?.question ?? "").trim();
    if (question.length < 8) {
      return res.status(400).json({ error: "question must be at least 8 characters" });
    }
    if (question.length > 1000) {
      return res.status(400).json({ error: "question must be 1000 characters or less" });
    }
    const run = await store.createRun(question);
    loop.startRun(run.id);
    res.status(201).json(run);
  } catch (err) {
    next(err);
  }
});

app.get("/api/runs/:id", async (req, res, next) => {
  try {
    const run = await store.getRun(req.params.id);
    if (!run) {
      return res.status(404).json({ error: "run not found" });
    }
    res.json(run);
  } catch (err) {
    next(err);
  }
});

// A run that is still marked running after a server stop needs this call.
app.post("/api/runs/:id/resume", async (req, res, next) => {
  try {
    const run = await store.getRun(req.params.id);
    if (!run) {
      return res.status(404).json({ error: "run not found" });
    }
    if (run.status !== "running") {
      return res.status(409).json({ error: `run is ${run.status}` });
    }
    if (!loop.startRun(run.id)) {
      return res.status(409).json({ error: "run is already running" });
    }
    res.status(202).json({ ok: true });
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
