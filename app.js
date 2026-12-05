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
const showHidden = document.querySelector("#show-hidden");
const hiddenLabel = document.querySelector("#hidden-label");
const summary = document.querySelector("#summary");
const toolList = document.querySelector("#tools");
const categories = [...new Set(catalog.map(tool => tool.category))];
const searchText = new Map(catalog.map(tool => [
  tool.id, [tool.name, tool.id, tool.use, ...tool.variants, ...tool.recipes].join(" ").toLowerCase()
]));
let state = {active: "Run 1", runs: [{name: "Run 1", marks: {}, hidden: {}}]};

function readSaves() {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved.runs.some(run => run.name === saved.active)) {
        for (const run of saved.runs) run.hidden ??= {};
        state = saved;
      }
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

function toolRow(tool, current, hidden) {
  const card = element("article", "", "tool");
  const heading = element("div", "", "tool-heading");
  const icon = element("img", "", "tool-icon");
  icon.alt = "";
  icon.width = 32;
  icon.height = 32;
  icon.loading = "lazy";
  icon.src = `icons/${tool.id}.png`;

  const title = element("h3");
  const toggle = element("button", tool.name, "tool-title");
  toggle.type = "button";
  toggle.setAttribute("aria-expanded", "false");
  const details = element("div", "", "tool-details");
  details.id = `tool-details-${tool.id}`;
  details.hidden = true;
  toggle.setAttribute("aria-controls", details.id);
  toggle.addEventListener("click", () => {
    details.hidden = !details.hidden;
    toggle.setAttribute("aria-expanded", String(!details.hidden));
  });
  title.append(toggle);

  const actions = element("div", "", "tool-actions");
  for (const [mark, label, symbol] of [["want", "Want", current === "want" ? "★" : "☆"], ["have", "Have", "✓"]]) {
    const button = element("button", "", "tool-mark");
    button.type = "button";
    button.dataset.tool = tool.id;
    button.dataset.mark = mark;
    button.title = label;
    button.setAttribute("aria-label", `${label} ${tool.name}`);
    button.setAttribute("aria-pressed", String(current === mark));
    const glyph = element("span", symbol);
    glyph.setAttribute("aria-hidden", "true");
    button.append(glyph);
    actions.append(button);
  }

  const visibility = element("button", "", "tool-visibility");
  visibility.type = "button";
  visibility.dataset.tool = tool.id;
  visibility.dataset.hidden = String(Boolean(hidden));
  visibility.title = hidden ? "Unhide" : "Hide";
  visibility.setAttribute("aria-label", `${visibility.title} ${tool.name}`);
  const eye = element("span", "", "visibility-icon");
  eye.setAttribute("aria-hidden", "true");
  visibility.append(eye);
  actions.append(visibility);
  heading.append(icon, title, actions);

  if (tool.use) details.append(element("p", tool.use));
  if (tool.variants.length) {
    details.append(element("h4", "Variants"), element("p", tool.variants.join(", ")));
  }
  if (tool.recipes.length) {
    const recipeList = element("ul");
    for (const recipe of tool.recipes) recipeList.append(element("li", recipe));
    details.append(element("h4", "Recipes"), recipeList);
  }
  card.append(heading, details);
  return card;
}

function renderTools() {
  const {marks, hidden} = activeRun();
  const terms = search.value.trim().toLowerCase().split(/\s+/);
  const visible = catalog.filter(tool =>
    (showHidden.checked || !hidden[tool.id]) &&
    (!category.value || tool.category === category.value) &&
    (!status.value || (marks[tool.id] || "unmarked") === status.value) &&
    terms.every(term => searchText.get(tool.id).includes(term))
  );
  const values = Object.entries(marks)
    .filter(([id]) => showHidden.checked || !hidden[id]).map(([, mark]) => mark);
  const wanted = values.filter(mark => mark === "want").length;
  const owned = values.filter(mark => mark === "have").length;
  summary.textContent = `${visible.length} of ${catalog.length} tools · ${wanted} want · ${owned} have`;
  const hiddenCount = Object.keys(hidden).length;
  hiddenLabel.textContent = hiddenCount ? `Show hidden (${hiddenCount})` : "Show hidden";
  toolList.replaceChildren();
  for (const name of categories) {
    const tools = visible.filter(tool => tool.category === name);
    if (!tools.length) continue;
    const grid = element("div", "", "tool-grid");
    for (const tool of tools) grid.append(toolRow(tool, marks[tool.id], hidden[tool.id]));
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
  state.runs.push({name, marks: {}, hidden: {}});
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
function refreshToolControl(tool, selector, fallback) {
  save();
  renderTools();
  const replacement = toolList.querySelector(`${selector}[data-tool="${CSS.escape(tool)}"]`);
  (replacement || fallback).focus({preventScroll: true});
}

toolList.addEventListener("click", event => {
  const button = event.target.closest("button[data-tool]");
  if (!button) return;
  const {tool, mark} = button.dataset;
  const {marks, hidden} = activeRun();
  if (mark) {
    if (marks[tool] === mark) delete marks[tool];
    else marks[tool] = mark;
    refreshToolControl(tool, `.tool-mark[data-mark="${mark}"]`, status);
    return;
  }
  if (hidden[tool]) delete hidden[tool];
  else hidden[tool] = true;
  refreshToolControl(tool, ".tool-visibility", showHidden);
});
search.addEventListener("input", renderTools);
category.addEventListener("change", renderTools);
status.addEventListener("change", renderTools);
showHidden.addEventListener("change", renderTools);
window.addEventListener("storage", event => {
  if (event.key !== storageKey || event.newValue === null) return;
  readSaves();
  renderRuns();
});

for (const name of categories) category.add(new Option(name, name));
readSaves();
renderRuns();
