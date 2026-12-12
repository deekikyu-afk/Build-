import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "..", "data");
const FILE = path.join(DATA_DIR, "tasks.json");

// All reads and writes go through one queue, so two requests cannot
// overwrite the same file at the same time.
let queue = Promise.resolve();

function serialize(job) {
  const run = queue.then(job, job);
  queue = run.catch(() => {});
  return run;
}

async function readAll() {
  try {
    const raw = await fs.readFile(FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

async function writeAll(tasks) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${FILE}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(tasks, null, 2) + "\n");
  await fs.rename(tmp, FILE);
}

export function list() {
  return serialize(readAll);
}

export function create(title) {
  return serialize(async () => {
    const tasks = await readAll();
    const task = {
      id: randomUUID(),
      title,
      done: false,
      createdAt: new Date().toISOString(),
    };
    tasks.push(task);
    await writeAll(tasks);
    return task;
  });
}

export function update(id, patch) {
  return serialize(async () => {
    const tasks = await readAll();
    const task = tasks.find((t) => t.id === id);
    if (!task) return null;
    Object.assign(task, patch);
    await writeAll(tasks);
    return task;
  });
}

export function remove(id) {
  return serialize(async () => {
    const tasks = await readAll();
    const next = tasks.filter((t) => t.id !== id);
    if (next.length === tasks.length) return false;
    await writeAll(next);
    return true;
  });
}
