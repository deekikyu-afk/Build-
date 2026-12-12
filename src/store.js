import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "..", "data");
const RUN_DIR = path.join(DATA_DIR, "runs");

// A run id comes back from the browser, so it must look exactly like a
// randomUUID before it is used in a file path.
const ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// All reads and writes go through one queue, so two requests cannot
// overwrite the same file at the same time.
let queue = Promise.resolve();

function serialize(job) {
  const run = queue.then(job, job);
  queue = run.catch(() => {});
  return run;
}

function fileFor(id) {
  return ID_PATTERN.test(String(id)) ? path.join(RUN_DIR, `${id}.json`) : null;
}

async function readRunFile(file) {
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch (err) {
    if (err.code === "ENOENT") return null;
    throw err;
  }
}

async function writeRunFile(file, run) {
  await fs.mkdir(RUN_DIR, { recursive: true });
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(run, null, 2) + "\n");
  await fs.rename(tmp, file);
}

function summarize(run) {
  return {
    id: run.id,
    question: run.question,
    status: run.status,
    stepCount: run.steps.length,
    noteCount: run.notes.length,
    stopReason: run.stopReason,
    createdAt: run.createdAt,
    updatedAt: run.updatedAt,
  };
}

export function listRuns() {
  return serialize(async () => {
    let names;
    try {
      names = await fs.readdir(RUN_DIR);
    } catch (err) {
      if (err.code === "ENOENT") return [];
      throw err;
    }
    const runs = [];
    for (const name of names) {
      if (!name.endsWith(".json")) continue;
      const run = await readRunFile(path.join(RUN_DIR, name));
      if (run) runs.push(run);
    }
    runs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return runs.map(summarize);
  });
}

export function createRun(question) {
  return serialize(async () => {
    const now = new Date().toISOString();
    const run = {
      id: randomUUID(),
      question,
      status: "running",
      stopReason: null,
      error: null,
      steps: [],
      notes: [],
      answer: null,
      createdAt: now,
      updatedAt: now,
    };
    await writeRunFile(fileFor(run.id), run);
    return run;
  });
}

export function getRun(id) {
  return serialize(async () => {
    const file = fileFor(id);
    return file ? readRunFile(file) : null;
  });
}

export function saveRun(run) {
  return serialize(async () => {
    const file = fileFor(run.id);
    if (!file) throw new Error("bad run id");
    const next = { ...run, updatedAt: new Date().toISOString() };
    await writeRunFile(file, next);
    return next;
  });
}
