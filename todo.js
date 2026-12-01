const STORAGE_KEY = "csae104_todo_tasks";
const QUOTE_API_URL = "https://dummyjson.com/quotes/random";

const FALLBACK_QUOTES = [
    { quote: "Action is the foundational key to all success.", author: "Pablo Picasso" },
    { quote: "Small daily improvements over time lead to stunning results.", author: "Robin Sharma" },
    { quote: "Focus on being productive instead of busy.", author: "Tim Ferriss" },
];

const todoForm = document.getElementById("todoForm");
const taskInput = document.getElementById("taskInput");
const formError = document.getElementById("formError");
const todoList = document.getElementById("todoList");
const emptyState = document.getElementById("emptyState");
const remainingCount = document.getElementById("remainingCount");
const summaryStats = document.getElementById("summaryStats");
const filterGroup = document.getElementById("filterGroup");
const clearCompletedBtn = document.getElementById("clearCompleted");
const quoteText = document.getElementById("quoteText");
const quoteAuthor = document.getElementById("quoteAuthor");
const refreshQuoteBtn = document.getElementById("refreshQuote");
const themeToggle = document.getElementById("themeToggle");
const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');

let tasks = loadTasks();
let activeFilter = "all";

function loadTasks() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(parsed)) return [];
        return parsed.filter(
            (item) =>
                item &&
                typeof item.id === "string" &&
                typeof item.text === "string" &&
                typeof item.completed === "boolean"
        );
    } catch (error) {
        return [];
    }
}

function saveTasks(list) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (error) {}
}

function setValidationError(message) {
    const hasError = Boolean(message);
    formError.textContent = message;
    taskInput.setAttribute("aria-invalid", hasError ? "true" : "false");

    const errorId = taskInput.dataset.error;
    if (errorId) {
        if (hasError) {
            taskInput.setAttribute("aria-describedby", errorId);
        } else {
            taskInput.removeAttribute("aria-describedby");
        }
    }
}

function getFilteredTasks() {
    if (activeFilter === "active") {
        return tasks.filter((task) => !task.completed);
    }
    if (activeFilter === "completed") {
        return tasks.filter((task) => task.completed);
    }
    return tasks;
}

function createTaskElement(task) {
    const li = document.createElement("li");
    li.className = task.completed ? "todo-item is-completed" : "todo-item";
    li.dataset.id = task.id;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "todo-check";
    checkbox.id = `task-${task.id}`;
    checkbox.checked = task.completed;
    checkbox.dataset.action = "toggle";

    const label = document.createElement("label");
    label.className = "todo-label";
    label.htmlFor = checkbox.id;
    label.textContent = task.text;

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "delete-btn";
    deleteBtn.dataset.action = "delete";
    deleteBtn.textContent = "Delete";
    deleteBtn.setAttribute("aria-label", `Delete "${task.text}"`);

    li.append(checkbox, label, deleteBtn);
    return li;
}

function render() {
    const visibleTasks = getFilteredTasks();
    const remaining = tasks.filter((task) => !task.completed).length;
    const completed = tasks.filter((task) => task.completed).length;

    todoList.replaceChildren(...visibleTasks.map((task) => createTaskElement(task)));

    if (remaining === 0 && tasks.length > 0) {
        remainingCount.textContent = "0 tasks remaining — all caught up!";
    } else {
        remainingCount.textContent = `${remaining} ${remaining === 1 ? "task" : "tasks"} remaining`;
    }

    summaryStats.textContent = `${tasks.length} total • ${completed} completed`;
    clearCompletedBtn.classList.toggle("hidden", completed === 0);

    if (visibleTasks.length === 0) {
        if (tasks.length === 0) {
            emptyState.textContent = "No tasks yet. Add your first task above.";
        } else if (activeFilter === "active") {
            emptyState.textContent = "No active tasks remaining.";
        } else {
            emptyState.textContent = "No completed tasks yet.";
        }
        emptyState.classList.remove("hidden");
    } else {
        emptyState.classList.add("hidden");
    }

    filterGroup.querySelectorAll(".filter-btn").forEach((btn) => {
        const isCurrent = btn.dataset.filter === activeFilter;
        btn.classList.toggle("is-active", isCurrent);
        btn.setAttribute("aria-pressed", isCurrent ? "true" : "false");
    });
}

function addTask(rawText) {
    const trimmed = rawText.trim();
    if (!trimmed) {
        setValidationError("Please enter a task before adding.");
        taskInput.focus();
        return false;
    }

    const normalized = trimmed.toLowerCase();
    const duplicate = tasks.some((task) => task.text.trim().toLowerCase() === normalized);
    if (duplicate) {
        setValidationError("That task is already on your list.");
        taskInput.focus();
        taskInput.select();
        return false;
    }

    const newTask = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        text: trimmed,
        completed: false,
    };

    tasks = [newTask, ...tasks];
    saveTasks(tasks);
    setValidationError("");
    taskInput.value = "";
    render();
    taskInput.focus();
    return true;
}

function toggleTask(id) {
    tasks = tasks.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task
    );
    saveTasks(tasks);
    render();
}

function deleteTask(id) {
    tasks = tasks.filter((task) => task.id !== id);
    saveTasks(tasks);
    render();
}

todoForm.addEventListener("submit", (event) => {
    event.preventDefault();
    addTask(taskInput.value);
});

taskInput.addEventListener("input", () => {
    if (formError.textContent) {
        setValidationError("");
    }
});

todoList.addEventListener("change", (event) => {
    const checkbox = event.target.closest('[data-action="toggle"]');
    if (!checkbox) return;
    const item = checkbox.closest(".todo-item");
    if (item?.dataset.id) {
        toggleTask(item.dataset.id);
    }
});

todoList.addEventListener("click", (event) => {
    const deleteBtn = event.target.closest('[data-action="delete"]');
    if (!deleteBtn) return;
    const item = deleteBtn.closest(".todo-item");
    if (item?.dataset.id) {
        deleteTask(item.dataset.id);
    }
});

filterGroup.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-filter]");
    if (!btn) return;
    activeFilter = btn.dataset.filter;
    render();
});

clearCompletedBtn.addEventListener("click", () => {
    tasks = tasks.filter((task) => !task.completed);
    saveTasks(tasks);
    render();
});

async function loadDailyQuote() {
    refreshQuoteBtn.disabled = true;
    quoteText.textContent = "Loading daily quote...";
    quoteAuthor.textContent = "";

    try {
        const response = await fetch(QUOTE_API_URL);
        if (!response.ok) {
            throw new Error(`Request failed with status ${response.status}`);
        }
        const data = await response.json();
        quoteText.textContent = `“${data.quote}”`;
        quoteAuthor.textContent = `— ${data.author}`;
    } catch (error) {
        const fallback = FALLBACK_QUOTES[Math.floor(Math.random() * FALLBACK_QUOTES.length)];
        quoteText.textContent = `“${fallback.quote}”`;
        quoteAuthor.textContent = `— ${fallback.author} (Offline fallback)`;
    } finally {
        refreshQuoteBtn.disabled = false;
    }
}

refreshQuoteBtn.addEventListener("click", () => {
    loadDailyQuote();
});

if (themeToggle && colorSchemeMeta) {
    const darkMedia = window.matchMedia("(prefers-color-scheme: dark)");

    themeToggle.addEventListener("click", () => {
        const current = colorSchemeMeta.content === "dark" ||
            (colorSchemeMeta.content === "light dark" && darkMedia.matches)
            ? "dark"
            : "light";
        const next = current === "dark" ? "light" : "dark";
        colorSchemeMeta.content = next;
        try {
            localStorage.setItem("todo_theme", next);
        } catch (error) {}
    });
}

render();
loadDailyQuote();
