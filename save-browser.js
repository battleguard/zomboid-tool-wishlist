"use strict";

const scanSaves = document.querySelector("#scan-saves");
const scanStatus = document.querySelector("#scan-status");
const scanResults = document.querySelector("#scan-results");

async function findSaveNames(folder, relative = [], depth = 2) {
  try {
    await folder.getFileHandle("map_ver.bin");
    return [relative.length ? relative.join(" / ") : folder.name];
  } catch (error) {
    if (error.name !== "NotFoundError" && error.name !== "TypeMismatchError") throw error;
  }

  const names = [];
  if (depth === 0) return names;
  // Saves / game mode / world. Stop at the marker without opening map or inventory files.
  for await (const child of folder.values()) {
    if (child.kind !== "directory") continue;
    names.push(...await findSaveNames(child, [...relative, child.name], depth - 1));
  }
  return names;
}

if (typeof window.showDirectoryPicker !== "function") {
  scanSaves.disabled = true;
  scanStatus.textContent = "Folder selection is available in desktop Chrome and Edge.";
}

scanSaves.addEventListener("click", async () => {
  scanSaves.disabled = true;
  try {
    const folder = await window.showDirectoryPicker({mode: "read", id: "zomboid-saves"});
    scanResults.hidden = true;
    scanResults.replaceChildren();
    scanStatus.textContent = "Looking for saves…";
    const names = await findSaveNames(folder);
    names.sort((a, b) => a.localeCompare(b));
    for (const name of names) {
      const item = document.createElement("li");
      item.textContent = name;
      scanResults.append(item);
    }
    scanResults.hidden = names.length === 0;
    scanStatus.textContent = names.length
      ? `Found ${names.length} ${names.length === 1 ? "save" : "saves"}.`
      : "No saves found. Choose the Saves folder, a game mode folder, or a save folder.";
  } catch (error) {
    scanStatus.textContent = error.name === "AbortError"
      ? "Folder selection canceled."
      : "This folder could not be read. Try selecting the save folder directly.";
  } finally {
    scanSaves.disabled = false;
  }
});
