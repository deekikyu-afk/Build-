// The model picks one action for the next step. Phase 1 uses a fixed policy
// so the loop runs without a key. Phase 2 adds the real model call behind
// nextAction, so the loop itself does not change.
import { TOOL_NAMES } from "./tools.js";

const MAX_READS = 2;

function firstSearch(run) {
  return run.steps.find((step) => step.tool === "search_web" && step.ok);
}

function readPages(run) {
  return run.steps.filter((step) => step.tool === "read_page" && step.ok);
}

export async function nextAction(run) {
  const search = firstSearch(run);
  if (!search) {
    return { tool: "search_web", args: { query: run.question } };
  }

  const reads = readPages(run);
  if (reads.length < MAX_READS) {
    const next = search.data.results[reads.length];
    return { tool: "read_page", args: { url: next.url } };
  }

  if (run.notes.length < MAX_READS) {
    const used = new Set(run.notes.map((note) => note.source));
    const page = reads.find((step) => !used.has(step.args.url)) || reads.at(-1);
    return { tool: "save_note", args: { text: page.data.text, source: page.args.url } };
  }

  const lines = run.notes.map((note) => `- ${note.text} (${note.source})`);
  return {
    tool: "finish",
    args: {
      answer:
        "Phase 1 run. The loop collected these notes. A written report replaces this text in phase 3.\n\n" +
        lines.join("\n"),
    },
  };
}

export { MAX_READS, TOOL_NAMES };
