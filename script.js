// --- DOM refs ---
const taskInput   = document.getElementById("task-input");
const dateInput   = document.getElementById("date-input");
const timeInput   = document.getElementById("time-input");
const addBtn      = document.getElementById("add-btn");
const clearBtn    = document.getElementById("clear-btn");
const taskList    = document.getElementById("task-list");
const emptyMsg    = document.getElementById("empty-message");
const taskCount   = document.getElementById("task-count");
const dateError   = document.getElementById("date-error");

const usernameDisplay  = document.getElementById("username-display");
const usernameValue    = document.getElementById("username-value");
const usernameChangeBtn= document.getElementById("username-change-btn");
const usernameForm     = document.getElementById("username-form");
const usernameInput    = document.getElementById("username-input");
const usernameSaveBtn  = document.getElementById("username-save-btn");

const confirmOverlay   = document.getElementById("confirm-overlay");
const confirmMessage   = document.getElementById("confirm-message");
const confirmOkBtn     = document.getElementById("confirm-ok-btn");
const confirmCancelBtn = document.getElementById("confirm-cancel-btn");

// ─── Username ────────────────────────────────────────────────────────────────
const USERNAME_KEY = "todo_username";

function getUsername() { return localStorage.getItem(USERNAME_KEY) || ""; }

function initUsername() {
  const saved = getUsername();
  if (saved) {
    usernameValue.textContent = saved;
    usernameDisplay.style.display = "flex";
    usernameForm.style.display    = "none";
  } else {
    usernameDisplay.style.display = "none";
    usernameForm.style.display    = "flex";
    usernameInput.focus();
  }
}

function commitUsername() {
  const name = usernameInput.value.trim();
  if (!name) return;
  localStorage.setItem(USERNAME_KEY, name);
  usernameValue.textContent         = name;
  usernameDisplay.style.display     = "flex";
  usernameForm.style.display        = "none";
  usernameInput.value               = "";
  usernameInput.style.borderColor   = "";
}

usernameSaveBtn.addEventListener("click", commitUsername);
usernameInput.addEventListener("keydown", e => { if (e.key === "Enter") commitUsername(); });
usernameChangeBtn.addEventListener("click", function () {
  usernameInput.value           = getUsername();
  usernameDisplay.style.display = "none";
  usernameForm.style.display    = "flex";
  usernameInput.focus();
  usernameInput.select();
});

// ─── Modal ───────────────────────────────────────────────────────────────────
let pendingConfirm = null;

function closeModal() {
  confirmOverlay.style.display  = "none";
  confirmOkBtn.style.display    = "";
  confirmCancelBtn.textContent  = "Cancel";
  pendingConfirm = null;
}

function showConfirm(message, okLabel, onConfirm) {
  confirmMessage.textContent   = message;
  confirmOkBtn.textContent     = okLabel;
  confirmOkBtn.style.display   = "";
  confirmCancelBtn.textContent = "Cancel";
  confirmOverlay.style.display = "flex";
  pendingConfirm = onConfirm;
}

function showAlert(message) {
  confirmMessage.textContent   = message;
  confirmOkBtn.style.display   = "none";
  confirmCancelBtn.textContent = "Close";
  confirmOverlay.style.display = "flex";
  pendingConfirm = null;
}

confirmOkBtn.addEventListener("click", function () {
  const cb = pendingConfirm;
  closeModal();
  if (cb) cb();
});
confirmCancelBtn.addEventListener("click", closeModal);
confirmOverlay.addEventListener("click", e => { if (e.target === confirmOverlay) closeModal(); });

// ─── Add task ────────────────────────────────────────────────────────────────
addBtn.addEventListener("click", addTask);
taskInput.addEventListener("keydown", e => { if (e.key === "Enter") addTask(); });

function addTask() {
  const text = taskInput.value.trim();
  if (!text) return;

  const dueDate = dateInput.value;
  const dueTime = timeInput.value;

  if (!dueDate) {
    showDateError("Due date is required.");
    dateInput.focus();
    return;
  }

  if (isPastDue(dueDate, dueTime)) {
    showDateError("Due date/time cannot be in the past.");
    return;
  }

  clearDateError();
  taskList.appendChild(createTaskElement(text, dueDate, dueTime));
  taskInput.value = "";
  dateInput.value = "";
  timeInput.value = "";
  taskInput.focus();
  refreshFooter();
}

// ─── Clear all ───────────────────────────────────────────────────────────────
clearBtn.addEventListener("click", function () {
  if (taskList.children.length === 0) return;
  showConfirm("Delete all tasks?", "Clear all", function () {
    taskList.innerHTML = "";
    refreshFooter();
  });
});

// ─── Error helpers ────────────────────────────────────────────────────────────
function showDateError(msg) { dateError.textContent = msg; dateError.style.display = "block"; }
function clearDateError()   { dateError.textContent = "";  dateError.style.display = "none";  }

// ─── Task element ─────────────────────────────────────────────────────────────
function createTaskElement(text, dueDate, dueTime) {
  const li    = document.createElement("li");
  li.classList.add("task-item");

  const state = { dueDate, dueTime };

  // Checkbox
  const checkbox = document.createElement("input");
  checkbox.type  = "checkbox";

  // Left: task text
  const taskBody = document.createElement("div");
  taskBody.classList.add("task-body");

  const span = document.createElement("span");
  span.classList.add("task-text");
  span.textContent = text;
  span.title = "Click to edit";
  taskBody.appendChild(span);
  span.addEventListener("click", () => { if (!li.classList.contains("completed")) startTextEdit(span, taskBody); });

  // Right: meta column
  const taskMeta = document.createElement("div");
  taskMeta.classList.add("task-meta");

  const createdLabel = document.createElement("span");
  createdLabel.classList.add("created-label");
  createdLabel.textContent = getEasternTimestamp();
  taskMeta.appendChild(createdLabel);

  let dueBadge = null;
  if (dueDate) {
    dueBadge = document.createElement("span");
    dueBadge.classList.add("due-badge");
    dueBadge.textContent = formatDue(dueDate, dueTime);
    dueBadge.title = "Click to edit";
    updateDueBadgeStyle(dueBadge, state, false);
    taskMeta.appendChild(dueBadge);
    dueBadge.addEventListener("click", () => { if (!li.classList.contains("completed")) startDueEdit(dueBadge, taskMeta, state); });
  }

  const completedLabel = document.createElement("span");
  completedLabel.classList.add("completed-label");
  completedLabel.style.display = "none";
  taskMeta.appendChild(completedLabel);

  // Checkbox: intercept → username check → confirmation
  checkbox.addEventListener("change", function () {
    if (checkbox.checked) {
      checkbox.checked = false;

      const username = getUsername();
      if (!username) {
        usernameForm.style.display    = "flex";
        usernameDisplay.style.display = "none";
        usernameInput.focus();
        usernameInput.style.borderColor = "#111";
        usernameInput.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }

      showConfirm(`Mark "${span.textContent}" as completed?`, "Mark as completed", function () {
        checkbox.checked = true;
        li.classList.add("completed");
        li.dataset.completedAt = Date.now().toString();
        if (dueBadge) updateDueBadgeStyle(dueBadge, state, true);
        completedLabel.textContent   = username + " · " + getEasternTimestamp();
        completedLabel.style.display = "block";
      });
    } else {
      li.classList.remove("completed");
      delete li.dataset.completedAt;
      if (dueBadge) updateDueBadgeStyle(dueBadge, state, false);
      completedLabel.style.display = "none";
    }
  });

  // Delete
  const deleteBtn = document.createElement("button");
  deleteBtn.classList.add("delete-btn");
  deleteBtn.textContent = "✕";
  deleteBtn.title = "Delete task";
  deleteBtn.addEventListener("click", function () {
    if (li.classList.contains("completed")) {
      const elapsed    = Date.now() - parseInt(li.dataset.completedAt || "0");
      const sevenDays  = 7 * 24 * 60 * 60 * 1000;
      if (elapsed < sevenDays) {
        const days = Math.ceil((sevenDays - elapsed) / 86400000);
        showAlert(`Cannot delete: wait ${days} more day${days !== 1 ? "s" : ""} after completion.`);
        return;
      }
      showConfirm("Delete this completed task?", "Delete", function () { li.remove(); refreshFooter(); });
    } else {
      showConfirm(`Delete "${span.textContent}"?`, "Delete", function () { li.remove(); refreshFooter(); });
    }
  });

  li.appendChild(checkbox);
  li.appendChild(taskBody);
  li.appendChild(taskMeta);
  li.appendChild(deleteBtn);

  return li;
}

// ─── Inline text edit ────────────────────────────────────────────────────────
function startTextEdit(span, taskBody) {
  const input  = document.createElement("input");
  input.type   = "text";
  input.value  = span.textContent;
  input.classList.add("task-edit-input");
  let done = false;

  function commit() {
    if (done) return; done = true;
    const t = input.value.trim();
    if (t) span.textContent = t;
    if (taskBody.contains(input)) taskBody.replaceChild(span, input);
  }

  input.addEventListener("blur", commit);
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter")  { e.preventDefault(); input.blur(); }
    if (e.key === "Escape") { done = true; if (taskBody.contains(input)) taskBody.replaceChild(span, input); }
  });
  taskBody.replaceChild(input, span);
  input.focus(); input.select();
}

// ─── Inline due date edit ────────────────────────────────────────────────────
function startDueEdit(dueBadge, taskMeta, state) {
  const form = document.createElement("div");
  form.classList.add("due-edit-form");

  const dateInp = document.createElement("input");
  dateInp.type  = "date";
  dateInp.value = state.dueDate || "";
  dateInp.classList.add("due-edit-input");

  const timeInp = document.createElement("input");
  timeInp.type  = "time";
  timeInp.value = state.dueTime || "";
  timeInp.classList.add("due-edit-input");

  const actions   = document.createElement("div");
  actions.classList.add("due-edit-actions");
  const errorSpan = document.createElement("span");
  errorSpan.classList.add("due-edit-error");
  const saveBtn   = document.createElement("button");
  saveBtn.textContent = "Save";
  saveBtn.classList.add("due-edit-save");
  const cancelBtn = document.createElement("button");
  cancelBtn.textContent = "Cancel";
  cancelBtn.classList.add("due-edit-cancel");
  actions.appendChild(errorSpan);
  actions.appendChild(saveBtn);
  actions.appendChild(cancelBtn);
  form.appendChild(dateInp);
  form.appendChild(timeInp);
  form.appendChild(actions);
  taskMeta.replaceChild(form, dueBadge);
  dateInp.focus();

  function commit() {
    const nd = dateInp.value, nt = timeInp.value;
    if (!nd) { errorSpan.textContent = "Date required."; return; }
    if (isPastDue(nd, nt)) { dateInp.style.borderColor = "#000"; errorSpan.textContent = "Date/time is in the past."; return; }
    state.dueDate = nd; state.dueTime = nt;
    dueBadge.textContent = formatDue(nd, nt);
    updateDueBadgeStyle(dueBadge, state, false);
    taskMeta.replaceChild(dueBadge, form);
  }

  function cancel() { taskMeta.replaceChild(dueBadge, form); }

  saveBtn.addEventListener("click", commit);
  cancelBtn.addEventListener("click", cancel);
  [dateInp, timeInp].forEach(inp => {
    inp.addEventListener("keydown", e => { if (e.key === "Enter") commit(); if (e.key === "Escape") cancel(); });
  });
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function getEasternTimestamp() {
  const now   = new Date();
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/New_York",
    day: "2-digit", month: "2-digit", year: "numeric",
  }).formatToParts(now);
  const d = {};
  parts.forEach(({ type, value }) => { d[type] = value; });
  const time = now.toLocaleTimeString("en-US", {
    timeZone: "America/New_York", hour: "numeric", minute: "2-digit", hour12: true,
  });
  return `${d.day}/${d.month}/${d.year} ${time}`;
}

function formatDate(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return `${String(d).padStart(2,"0")}/${String(m).padStart(2,"0")}/${y}`;
}

function formatDue(dateStr, timeStr) {
  const datePart = formatDate(dateStr);
  if (!timeStr) return datePart;
  const [y, m, d] = dateStr.split("-").map(Number);
  const [h, min]  = timeStr.split(":").map(Number);
  const timePart  = new Date(y, m-1, d, h, min).toLocaleTimeString("en-US", {
    hour: "numeric", minute: "2-digit", hour12: true,
  });
  return `${datePart} · ${timePart}`;
}

function isPastDue(dateStr, timeStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (timeStr) {
    const [h, min] = timeStr.split(":").map(Number);
    return new Date(y, m-1, d, h, min) <= new Date();
  }
  const due = new Date(y, m-1, d);
  const today = new Date(); today.setHours(0,0,0,0);
  return due < today;
}

function updateDueBadgeStyle(badge, state, completed) {
  badge.classList.remove("due-overdue", "due-today", "due-upcoming");
  if (completed) return;
  const [y, m, d] = state.dueDate.split("-").map(Number);
  const due = state.dueTime
    ? new Date(y, m-1, d, ...state.dueTime.split(":").map(Number))
    : new Date(y, m-1, d, 23, 59, 59);
  const now = new Date();
  const todayEnd = new Date(); todayEnd.setHours(23,59,59,999);
  if (due < now) badge.classList.add("due-overdue");
  else if (due <= todayEnd) badge.classList.add("due-today");
  else badge.classList.add("due-upcoming");
}

function refreshFooter() {
  const n = taskList.children.length;
  emptyMsg.style.display  = n === 0 ? "block" : "none";
  clearBtn.style.display  = n === 0 ? "none"  : "inline-block";
  taskCount.textContent   = n === 0 ? "" : `${n} task${n !== 1 ? "s" : ""}`;
}

document.getElementById("quit-btn").addEventListener("click", function () {
  window.open("", "_self", "");
  window.close();
});

initUsername();
refreshFooter();
