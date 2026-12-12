// Tools the agent may call. Each one returns a short summary for the trace
// and optional data the model can use in the next step.

function slugOf(text) {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "topic"
  );
}

function titleOf(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Phase 1 has no search key, so these two tools return clear synthetic text
// instead of real pages. The trace says synthetic on purpose, so no run can
// look like it used real sources. Phase 2 swaps the bodies for Tavily calls.
async function searchWeb({ query }) {
  const slug = slugOf(query);
  const results = [1, 2, 3].map((n) => ({
    title: `${titleOf(query)} - synthetic source ${n}`,
    url: `https://example.org/${slug}/${n}`,
    snippet: `Synthetic source ${n} for "${query}". No live search is connected yet.`,
  }));
  return {
    summary: `${results.length} synthetic results`,
    data: { results },
  };
}

async function readPage({ url }) {
  const text =
    `This is synthetic page text for ${url}. ` +
    "The bounded loop reads it, saves a note, and moves on. " +
    "A real page fetch replaces this text in phase 2.";
  return {
    summary: `read ${url}`,
    data: { url, text },
  };
}

async function saveNote({ text, source }, run) {
  const note = {
    id: String(run.notes.length + 1),
    text: String(text).slice(0, 1000),
    source: String(source ?? ""),
  };
  run.notes.push(note);
  return {
    summary: `saved note ${note.id} from ${note.source || "no source"}`,
    data: { noteId: note.id },
  };
}

const tools = { search_web: searchWeb, read_page: readPage, save_note: saveNote };

export const TOOL_NAMES = [...Object.keys(tools), "finish"];

export function runTool(name, args = {}, run) {
  const tool = tools[name];
  if (!tool) throw new Error(`unknown tool: ${name}`);
  return tool(args, run);
}
