// Bounded agent loop. The model picks one tool per step, the loop runs it and
// saves the run to disk after every step. A restart can resume a run from the
// last saved step, and the step cap stops a loop that will not finish.
import * as store from "../store.js";
import { nextAction } from "./llm.js";
import { runTool } from "./tools.js";

export const MAX_STEPS = 12;

// One loop per run at a time, so a second resume cannot double-run a run.
const active = new Set();

export function isActive(id) {
  return active.has(id);
}

export function startRun(id) {
  if (active.has(id)) return false;
  active.add(id);
  runLoop(id)
    .catch((err) => {
      console.error(`run ${id} failed:`, err);
    })
    .finally(() => active.delete(id));
  return true;
}

async function runLoop(id) {
  const run = await store.getRun(id);
  if (!run || run.status !== "running") return;

  while (run.status === "running" && run.steps.length < MAX_STEPS) {
    const action = await nextAction(run);

    if (action.tool === "finish") {
      run.answer = String(action.args?.answer ?? "");
      run.status = "done";
      run.stopReason = "finish";
      await store.saveRun(run);
      return;
    }

    const step = await runStep(run, action);
    run.steps.push(step);
    await store.saveRun(run);
  }

  if (run.status === "running") {
    run.status = "stopped";
    run.stopReason = "max_steps";
    await store.saveRun(run);
  }
}

async function runStep(run, action) {
  const started = Date.now();
  const step = {
    n: run.steps.length + 1,
    at: new Date().toISOString(),
    tool: action.tool,
    args: action.args ?? {},
  };

  try {
    const result = await runTool(action.tool, step.args, run);
    step.ok = true;
    step.summary = result.summary;
    step.data = result.data;
  } catch (err) {
    // A failed tool is a normal step in the trace, not a crash. The model can
    // see it and choose again.
    step.ok = false;
    step.summary = err.message;
  }

  step.ms = Date.now() - started;
  return step;
}
