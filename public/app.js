const form = document.getElementById("ask-form");
const questionInput = document.getElementById("question");
const runsList = document.getElementById("runs");
const emptyBox = document.getElementById("empty");
const errorBox = document.getElementById("error");
const detail = document.getElementById("detail");
const detailTitle = document.getElementById("detail-title");
const detailStatus = document.getElementById("detail-status");
const stepsList = document.getElementById("steps");
const notesList = document.getElementById("notes");
const answerBox = document.getElementById("answer-box");
const answerText = document.getElementById("answer");
const resumeButton = document.getElementById("resume");

let selectedId = null;
let selectedStatus = null;
let anyRunning = false;
let pollTimer = null;

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body.error) message = body.error;
    } catch {}
    throw new Error(message);
  }
  return res.status === 204 ? null : res.json();
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = !message;
}

function statusText(run) {
  if (run.status === "stopped" && run.stopReason === "max_steps") {
    return `stopped at the ${run.steps.length} step cap`;
  }
  return run.status;
}

function renderList(runs) {
  runsList.replaceChildren();
  emptyBox.hidden = runs.length > 0;
  anyRunning = runs.some((run) => run.status === "running");

  for (const run of runs) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "run";

    const title = document.createElement("span");
    title.className = "run-question";
    title.textContent = run.question;

    const meta = document.createElement("span");
    meta.className = "run-meta";
    meta.textContent = `${statusText(run)} - ${run.stepCount} steps - ${run.noteCount} notes`;

    button.append(title, meta);
    button.addEventListener("click", () => {
      selectedId = run.id;
      loadRun(run.id);
    });

    item.append(button);
    runsList.append(item);
  }

}

// Poll while any run or the shown run is still running, so a fast run that
// ends before the first refresh still shows its saved steps.
function schedulePolling() {
  const need = anyRunning || selectedStatus === "running";
  if (need && !pollTimer) {
    pollTimer = setInterval(tick, 2000);
  }
  if (!need && pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

async function tick() {
  await refreshList();
  if (selectedId) await loadRun(selectedId, true);
  schedulePolling();
}

function renderRun(run) {
  detail.hidden = false;
  detailTitle.textContent = run.question;
  detailStatus.textContent =
    `Status: ${statusText(run)} - ${run.steps.length} steps - ${run.notes.length} notes` +
    (run.error ? ` - ${run.error}` : "");

  resumeButton.hidden = run.status !== "running";

  stepsList.replaceChildren();
  for (const step of run.steps) {
    const item = document.createElement("li");
    const head = document.createElement("div");
    head.className = "step-head";

    const tool = document.createElement("strong");
    tool.textContent = step.ok ? step.tool : `${step.tool} (failed)`;

    const time = document.createElement("span");
    time.className = "muted";
    time.textContent = `${step.ms} ms`;

    head.append(tool, time);

    const args = document.createElement("code");
    args.textContent = JSON.stringify(step.args);

    const summary = document.createElement("p");
    summary.className = "muted";
    summary.textContent = step.summary;

    item.append(head, args, summary);
    stepsList.append(item);
  }
  if (run.steps.length === 0) {
    const item = document.createElement("li");
    item.className = "muted";
    item.textContent = "No steps saved yet.";
    stepsList.append(item);
  }

  notesList.replaceChildren();
  for (const note of run.notes) {
    const item = document.createElement("li");
    const text = document.createElement("p");
    text.textContent = note.text;
    const source = document.createElement("p");
    source.className = "muted";
    source.textContent = note.source || "no source";
    item.append(text, source);
    notesList.append(item);
  }
  if (run.notes.length === 0) {
    const item = document.createElement("li");
    item.className = "muted";
    item.textContent = "No notes saved yet.";
    notesList.append(item);
  }

  answerBox.hidden = !run.answer;
  answerText.textContent = run.answer || "";
}

async function refreshList() {
  try {
    renderList(await api("/api/runs"));
  } catch (err) {
    showError(err.message);
  }
  schedulePolling();
}

async function loadRun(id, quiet = false) {
  try {
    const run = await api(`/api/runs/${id}`);
    selectedStatus = run.status;
    renderRun(run);
    if (!quiet) scrollToDetail();
  } catch (err) {
    if (!quiet) showError(err.message);
  }
  schedulePolling();
}

function scrollToDetail() {
  detail.scrollIntoView({ block: "start", behavior: "smooth" });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const question = questionInput.value.trim();
  if (question.length < 8) {
    showError("Ask a longer question. At least 8 characters.");
    return;
  }
  try {
    showError("");
    const run = await api("/api/runs", {
      method: "POST",
      body: JSON.stringify({ question }),
    });
    questionInput.value = "";
    selectedId = run.id;
    selectedStatus = run.status;
    renderRun(run);
    await refreshList();
    await loadRun(run.id, true);
  } catch (err) {
    showError(err.message);
  }
});

resumeButton.addEventListener("click", async () => {
  if (!selectedId) return;
  try {
    showError("");
    await api(`/api/runs/${selectedId}/resume`, { method: "POST" });
    await loadRun(selectedId);
    await refreshList();
  } catch (err) {
    showError(err.message);
  }
});

refreshList();
