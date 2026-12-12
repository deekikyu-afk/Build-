import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test, { after, before } from "node:test";

const PORT = 3199;
const BASE = `http://127.0.0.1:${PORT}`;

let child;
let dataDir;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForHealth() {
  for (let i = 0; i < 100; i += 1) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return;
    } catch {}
    await sleep(50);
  }
  throw new Error("server did not start");
}

async function getRun(id) {
  const res = await fetch(`${BASE}/api/runs/${id}`);
  assert.equal(res.status, 200);
  return res.json();
}

async function waitForEnd(id) {
  for (let i = 0; i < 100; i += 1) {
    const run = await getRun(id);
    if (run.status !== "running") return run;
    await sleep(50);
  }
  throw new Error("run did not end");
}

before(async () => {
  dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "agent-test-"));
  child = spawn(process.execPath, ["server.js"], {
    env: { ...process.env, PORT: String(PORT), DATA_DIR: dataDir, OPENROUTER_API_KEY: "" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  await waitForHealth();
});

after(async () => {
  child.kill();
  await fs.rm(dataDir, { recursive: true, force: true });
});

test("health reports the step cap", async () => {
  const body = await (await fetch(`${BASE}/api/health`)).json();
  assert.equal(body.ok, true);
  assert.equal(body.maxSteps, 12);
});

test("a short question is refused", async () => {
  const res = await fetch(`${BASE}/api/runs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question: "hi" }),
  });
  assert.equal(res.status, 400);
  assert.match((await res.json()).error, /at least 8/);
});

test("a run searches, reads, saves notes and finishes", async () => {
  const res = await fetch(`${BASE}/api/runs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question: "How do agent loops stop safely?" }),
  });
  assert.equal(res.status, 201);
  const created = await res.json();
  assert.equal(created.status, "running");
  assert.equal(created.steps.length, 0);

  const run = await waitForEnd(created.id);
  assert.equal(run.status, "done");
  assert.equal(run.stopReason, "finish");
  assert.deepEqual(
    run.steps.map((step) => step.tool),
    ["search_web", "read_page", "read_page", "save_note", "save_note"],
  );
  assert.ok(run.steps.every((step) => step.ok));
  assert.equal(run.notes.length, 2);
  assert.ok(run.notes.every((note) => note.source.startsWith("https://example.org/")));
  assert.match(run.answer, /Phase 1 run/);
});

test("the run list shows saved runs", async () => {
  const runs = await (await fetch(`${BASE}/api/runs`)).json();
  assert.equal(runs.length, 1);
  assert.equal(runs[0].status, "done");
  assert.equal(runs[0].stepCount, 5);
  assert.equal(runs[0].noteCount, 2);
});

test("a bad run id is not found", async () => {
  const res = await fetch(`${BASE}/api/runs/not-a-uuid`);
  assert.equal(res.status, 404);
});

test("an unknown run id cannot be resumed", async () => {
  const res = await fetch(`${BASE}/api/runs/00000000-0000-4000-8000-000000000000/resume`, {
    method: "POST",
  });
  assert.equal(res.status, 404);
});

test("a finished run cannot be resumed", async () => {
  const runs = await (await fetch(`${BASE}/api/runs`)).json();
  const res = await fetch(`${BASE}/api/runs/${runs[0].id}/resume`, { method: "POST" });
  assert.equal(res.status, 409);
  assert.match((await res.json()).error, /done/);
});
