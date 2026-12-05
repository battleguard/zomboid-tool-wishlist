"use strict";

const storageKey = "zomboid-tool-wishlist:v1";
const runSelect = document.querySelector("#run");
const newRun = document.querySelector("#new-run");
const runForm = document.querySelector("#run-form");
const runName = document.querySelector("#run-name");
const runError = document.querySelector("#run-error");
const saveStatus = document.querySelector("#save-status");
const search = document.querySelector("#search");
const category = document.querySelector("#category");
const status = document.querySelector("#status");
const summary = document.querySelector("#summary");
const toolList = document.querySelector("#tools");
const categories = [...new Set(catalog.map(tool => tool.category))];
const searchText = new Map(catalog.map(tool => [
  tool.id, [tool.name, tool.id, tool.use, ...tool.variants, ...tool.recipes].join(" ").toLowerCase()
]));
let state = {active: "Run 1", runs: [{name: "Run 1", marks: {}}]};

function readSaves() {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved.runs.some(run => run.name === saved.active)) state = saved;
    }
  } catch {
    saveStatus.textContent = "Saved runs could not be loaded. Check browser storage.";
  }
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    saveStatus.textContent = "Saves stay in this browser.";
  } catch {
    saveStatus.textContent = "Browser storage is unavailable. Changes will be lost when you leave.";
  }
}

function activeRun() {
  return state.runs.find(run => run.name === state.active);
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function toolCard(tool, current) {
  const card = element("article", "", "tool");
  const choices = element("div", "", "choices");
  choices.setAttribute("role", "group");
  choices.setAttribute("aria-label", tool.name);
  for (const [mark, label] of [["want", "Want"], ["have", "Have"]]) {
    const button = element("button", label);
    button.type = "button";
    button.dataset.tool = tool.id;
    button.dataset.mark = mark;
    button.setAttribute("aria-pressed", String(current === mark));
    choices.append(button);
  }
  card.append(element("h3", tool.name));
  if (tool.use) card.append(element("p", tool.use, "tool-use"));
  card.append(choices);
  if (tool.variants.length || tool.recipes.length) {
    const details = element("details");
    details.append(element("summary", tool.recipes.length ? "Variants and recipes" : "Variants"));
    if (tool.variants.length) details.append(element("p", tool.variants.join(", ")));
    if (tool.recipes.length) {
      const recipeList = element("ul");
      for (const recipe of tool.recipes) recipeList.append(element("li", recipe));
      details.append(recipeList);
    }
    card.append(details);
  }
  return card;
}

function renderTools() {
  const {marks} = activeRun();
  const terms = search.value.trim().toLowerCase().split(/\s+/);
  const visible = catalog.filter(tool =>
    (!category.value || tool.category === category.value) &&
    (!status.value || (marks[tool.id] || "unmarked") === status.value) &&
    terms.every(term => searchText.get(tool.id).includes(term))
  );
  const values = Object.values(marks);
  const wanted = values.filter(mark => mark === "want").length;
  const owned = values.filter(mark => mark === "have").length;
  summary.textContent = `${visible.length} of ${catalog.length} tools · ${wanted} want · ${owned} have`;
  toolList.replaceChildren();
  for (const name of categories) {
    const tools = visible.filter(tool => tool.category === name);
    if (!tools.length) continue;
    const grid = element("div", "", "tool-grid");
    for (const tool of tools) grid.append(toolCard(tool, marks[tool.id]));
    toolList.append(element("h2", name), grid);
  }
  if (!visible.length) toolList.append(element("p", "No tools match these filters."));
}

function renderRuns() {
  runSelect.replaceChildren(...state.runs.map(run => new Option(run.name, run.name)));
  runSelect.value = state.active;
  renderTools();
}

function closeRunForm() {
  runForm.hidden = true;
  runError.hidden = true;
  runForm.reset();
}

newRun.addEventListener("click", () => {
  runForm.hidden = false;
  runName.focus();
});
document.querySelector("#cancel-run").addEventListener("click", () => {
  closeRunForm();
  newRun.focus();
});
runForm.addEventListener("submit", event => {
  event.preventDefault();
  const name = runName.value.trim();
  if (!name || state.runs.some(run => run.name.toLowerCase() === name.toLowerCase())) {
    runError.textContent = name ? "A run already uses that name." : "Enter a run name.";
    runError.hidden = false;
    runName.focus();
    return;
  }
  state.runs.push({name, marks: {}});
  state.active = name;
  status.value = "";
  save();
  closeRunForm();
  renderRuns();
  runSelect.focus();
});
runSelect.addEventListener("change", () => {
  state.active = runSelect.value;
  save();
  renderTools();
});
toolList.addEventListener("click", event => {
  const button = event.target.closest("button[data-mark]");
  if (!button) return;
  const {tool, mark} = button.dataset;
  const {marks} = activeRun();
  if (marks[tool] === mark) delete marks[tool];
  else marks[tool] = mark;
  save();
  renderTools();
  const replacement = [...toolList.querySelectorAll("button[data-mark]")].find(
    candidate => candidate.dataset.tool === tool && candidate.dataset.mark === mark
  );
  (replacement || status).focus();
});
search.addEventListener("input", renderTools);
category.addEventListener("change", renderTools);
status.addEventListener("change", renderTools);
window.addEventListener("storage", event => {
  if (event.key !== storageKey || event.newValue === null) return;
  readSaves();
  renderRuns();
});

for (const name of categories) category.add(new Option(name, name));
readSaves();
renderRuns();
