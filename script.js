const taskInput = document.getElementById("task-input");
const addBtn = document.getElementById("add-btn");
const taskList = document.getElementById("task-list");
const emptyMessage = document.getElementById("empty-message");

// Add a task when the button is clicked
addBtn.addEventListener("click", addTask);

// Also add a task when Enter is pressed in the input
taskInput.addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    addTask();
  }
});

function addTask() {
  const text = taskInput.value.trim();

  if (text === "") return; // Ignore empty input

  const li = createTaskElement(text);
  taskList.appendChild(li);

  taskInput.value = "";
  taskInput.focus();
  updateEmptyMessage();
}

function createTaskElement(text) {
  const li = document.createElement("li");
  li.classList.add("task-item");

  // Checkbox to mark as completed
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.addEventListener("change", function () {
    li.classList.toggle("completed", checkbox.checked);
  });

  // Task label
  const span = document.createElement("span");
  span.classList.add("task-text");
  span.textContent = text;

  // Delete button
  const deleteBtn = document.createElement("button");
  deleteBtn.classList.add("delete-btn");
  deleteBtn.textContent = "✕";
  deleteBtn.title = "Delete task";
  deleteBtn.addEventListener("click", function () {
    li.remove();
    updateEmptyMessage();
  });

  li.appendChild(checkbox);
  li.appendChild(span);
  li.appendChild(deleteBtn);

  return li;
}

function updateEmptyMessage() {
  const hasTasks = taskList.children.length > 0;
  emptyMessage.style.display = hasTasks ? "none" : "block";
}

// Set initial state
updateEmptyMessage();
