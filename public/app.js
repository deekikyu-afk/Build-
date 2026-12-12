const form = document.getElementById("add-form");
const input = document.getElementById("title");
const list = document.getElementById("list");
const empty = document.getElementById("empty");
const errorBox = document.getElementById("error");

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

function render(tasks) {
  list.replaceChildren();
  empty.hidden = tasks.length > 0;

  for (const task of tasks) {
    const item = document.createElement("li");
    if (task.done) item.classList.add("done");

    const label = document.createElement("label");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.done;
    checkbox.addEventListener("change", async () => {
      try {
        await api(`/api/tasks/${task.id}`, {
          method: "PATCH",
          body: JSON.stringify({ done: checkbox.checked }),
        });
        await refresh();
      } catch (err) {
        showError(err.message);
        checkbox.checked = task.done;
      }
    });

    const text = document.createElement("span");
    text.textContent = task.title;

    label.append(checkbox, text);

    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Delete";
    remove.className = "delete";
    remove.addEventListener("click", async () => {
      try {
        await api(`/api/tasks/${task.id}`, { method: "DELETE" });
        await refresh();
      } catch (err) {
        showError(err.message);
      }
    });

    item.append(label, remove);
    list.append(item);
  }
}

async function refresh() {
  try {
    const tasks = await api("/api/tasks");
    render(tasks);
  } catch (err) {
    showError(err.message);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = input.value.trim();
  if (!title) return;
  try {
    showError("");
    await api("/api/tasks", {
      method: "POST",
      body: JSON.stringify({ title }),
    });
    input.value = "";
    await refresh();
  } catch (err) {
    showError(err.message);
  }
});

refresh();
