const { app, BrowserWindow, ipcMain, dialog, shell } = require("electron");
const path = require("path");
const fs = require("fs");
const https = require("https");
const { spawn } = require("child_process");
const { updateSoulLinkPairFile } = require("./lib/soulLinkStore");
const { ensureDirectory, readJson, writeJson } = require("./lib/jsonStore");
const { createDefaultSettings, normalizeSettings } = require("./lib/settings");
const { importSaveFile } = require("./lib/saveLibrary");
const {
  addTrackerEntry,
  deleteTrackerEntry,
  enableTracker,
  getTrackerPath,
  moveTrackerEntry,
  readTracker,
  writeTracker
} = require("./lib/trackerStore");

const bundledDataDir = path.join(__dirname, "data");
const runtimeDataDir = path.join(app.getPath("userData"), "data");
const legacyRuntimeDataDirs = [
  path.join(app.getPath("appData"), "Citra Save Manager", "data"),
  path.join(app.getPath("appData"), "citrasavemanager", "data")
];
const pokemonFile = path.join(bundledDataDir, "pokemon.json");
const spriteFile = path.join(runtimeDataDir, "saveSprites.json");
const settingsFile = path.join(runtimeDataDir, "settings.json");
const soulLinkDir = path.join(runtimeDataDir, "SoulLinkData");
const nuzlockeDir = path.join(runtimeDataDir, "NuzlockeData");

function ensureTrackerDirectories() {
  ensureDirectory(soulLinkDir);
  ensureDirectory(nuzlockeDir);
}

function migrateLegacyRuntimeData() {
  const legacySources = [...legacyRuntimeDataDirs, bundledDataDir]
    .filter(source => path.resolve(source) !== path.resolve(runtimeDataDir));

  const migrateFile = (name, destination) => {
    if (fs.existsSync(destination)) return;

    const source = legacySources
      .map(directory => path.join(directory, name))
      .find(candidate => fs.existsSync(candidate));

    if (source) {
      ensureDirectory(path.dirname(destination));
      fs.copyFileSync(source, destination);
    }
  };

  const migrateTrackerDirectory = (directoryName, destination, collectionKey) => {
    ensureDirectory(destination);

    legacySources.forEach(sourceRoot => {
      const sourceDirectory = path.join(sourceRoot, directoryName);
      if (!fs.existsSync(sourceDirectory)) return;

      fs.readdirSync(sourceDirectory)
        .filter(name => name.endsWith(".json"))
        .forEach(name => {
          const source = path.join(sourceDirectory, name);
          const target = path.join(destination, name);
          const data = readJson(source, null);
          if (!fs.existsSync(target) && data?.[collectionKey]?.length > 0) {
            fs.copyFileSync(source, target);
          }
        });
    });
  };

  migrateFile("settings.json", settingsFile);
  migrateFile("saveSprites.json", spriteFile);
  migrateTrackerDirectory("SoulLinkData", soulLinkDir, "pairs");
  migrateTrackerDirectory("NuzlockeData", nuzlockeDir, "pokemon");
}

function registerIpcHandler(channel, handler) {
  ipcMain.handle(channel, async (event, ...args) => {
    try {
      return await handler(...args);
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
}

function ensureSettingsData() {
  if (!fs.existsSync(settingsFile)) {
    writeJson(settingsFile, createDefaultSettings());
  }
}

function ensureSpriteData() {
  if (!fs.existsSync(spriteFile)) {
    writeJson(spriteFile, {});
  }
}

async function ensurePokemonData() {
  if (fs.existsSync(pokemonFile)) {
    return;
  }

  if (app.isPackaged) {
    throw new Error("Bundled Pokémon data is missing from the application.");
  }

  ensureDirectory(bundledDataDir);

  console.log("Downloading Pokémon list (Gen 1–7)...");

  const url = "https://pokeapi.co/api/v2/pokemon?limit=807";

  const data = await new Promise((resolve, reject) => {
    https.get(url, res => {
      let body = "";
      res.on("data", chunk => body += chunk);
      res.on("end", () => resolve(JSON.parse(body)));
      res.on("error", reject);
    });
  });

  const cleaned = data.results.map((p, index) => ({
    id: index + 1,
    name: p.name.charAt(0).toUpperCase() + p.name.slice(1)
  }));

  writeJson(pokemonFile, cleaned);
  console.log("Pokémon list saved locally.");
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.loadFile("app/index.html");
}

app.whenReady().then(async () => {
  await ensurePokemonData();
  migrateLegacyRuntimeData();
  ensureSpriteData();
  ensureSettingsData();
  ensureTrackerDirectories();
  createWindow();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// Folder selector
ipcMain.handle("select-folder", async () => {
  const result = await dialog.showOpenDialog({
    properties: ["openDirectory"]
  });

  if (result.canceled) return null;
  return result.filePaths[0];
});

ipcMain.handle("select-emulator-executable", async () => {
  const result = await dialog.showOpenDialog({
    properties: ["openFile", "openDirectory"]
  });

  if (result.canceled) return null;
  return result.filePaths[0];
});

ipcMain.handle("select-save-file", async () => {
  const result = await dialog.showOpenDialog({
    title: "Choose a game-created save file",
    properties: ["openFile"]
  });

  return result.canceled ? null : result.filePaths[0];
});

registerIpcHandler("import-save", (sourcePath, libraryPath, saveName) => ({
  success: true,
  entry: importSaveFile(sourcePath, libraryPath, saveName)
}));

ipcMain.handle("open-external", async (event, url) => {
  try {
    await shell.openExternal(url);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle("launch-emulator", async (event, executablePath) => {
  try {
    executablePath = executablePath ? executablePath.replace(/^['"]|['"]$/g, "").trim() : "";

    if (!executablePath) {
      return { success: false, error: "No emulator executable path set." };
    }

    if (!fs.existsSync(executablePath)) {
      return { success: false, error: "Emulator path does not exist." };
    }

    let child;

    if (process.platform === "darwin" && executablePath.endsWith(".app")) {
      child = spawn("open", ["-a", executablePath], {
        detached: true,
        stdio: "ignore"
      });
    } else {
      child = spawn(executablePath, [], {
        detached: true,
        stdio: "ignore"
      });
    }

    child.unref();

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Read directory contents
ipcMain.handle("read-directory", async (event, folderPath) => {
  try {
    if (!folderPath || !fs.existsSync(folderPath)) {
      return { success: false, error: "Folder does not exist" };
    }

    const items = fs.readdirSync(folderPath, { withFileTypes: true });

    const entries = items.map(item => {
      const fullPath = path.join(folderPath, item.name);
      const stats = fs.statSync(fullPath);

      return {
        name: item.name,
        isDirectory: item.isDirectory(),
        fullPath,
        size: stats.size,
        mtime: stats.mtime
      };
    });

    return { success: true, entries };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

/**
 * Activate selected save:
 * Copies the selected save file into the emulator directory
 * and renames it to "main"
 */
ipcMain.handle("activate-save", async (event, sourcePath, destinationPath) => {
  try {
    // Sanitize paths (remove surrounding quotes and trim)
    sourcePath = sourcePath ? sourcePath.replace(/^['"]|['"]$/g, "").trim() : sourcePath;
    destinationPath = destinationPath ? destinationPath.replace(/^['"]|['"]$/g, "").trim() : destinationPath;

    if (!sourcePath || !fs.existsSync(sourcePath)) {
      return { success: false, error: "Source save does not exist" };
    }

    if (!destinationPath || !fs.existsSync(destinationPath)) {
      return { success: false, error: "Destination path does not exist" };
    }

    const targetPath = path.join(destinationPath, "main");

    // If a previous main file exists, remove it first
    if (fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath);
    }

    // Copy selected save to emulator folder as "main"
    fs.copyFileSync(sourcePath, targetPath);

    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

/**
 * Save Game:
 * Copies "main" from the Citra folder (Screen 1)
 * Back into the Save Library folder (Screen 2)
 * And renames it to the original save name
 */
ipcMain.handle("save-game", async (event, citraPath, libraryPath, saveName) => {
  try {
    // Sanitize paths (remove surrounding quotes and trim)
    citraPath = citraPath ? citraPath.replace(/^['"]|['"]$/g, "").trim() : citraPath;
    libraryPath = libraryPath ? libraryPath.replace(/^['"]|['"]$/g, "").trim() : libraryPath;

    if (!citraPath || !fs.existsSync(citraPath)) {
      return { success: false, error: "Citra folder does not exist" };
    }

    if (!libraryPath || !fs.existsSync(libraryPath)) {
      return { success: false, error: "Save library folder does not exist" };
    }

    if (!saveName) {
      return { success: false, error: "No save name provided" };
    }

    const mainPath = path.join(citraPath, "main");

    if (!fs.existsSync(mainPath)) {
      return { success: false, error: "No active save (main) found in Citra folder" };
    }

    const targetPath = path.join(libraryPath, saveName);

    // If the original save already exists, remove it first
    if (fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath);
    }

    // Copy main back to library and rename it
    fs.copyFileSync(mainPath, targetPath);

    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

/**
 * Duplicate Save:
 * Copies an existing save file inside the save library
 * And creates a new file with a different name
 */
ipcMain.handle("duplicate-save", async (event, libraryPath, originalName, newName) => {
  try {
    // Sanitize inputs
    libraryPath = libraryPath ? libraryPath.replace(/^['"]|['"]$/g, "").trim() : libraryPath;
    originalName = originalName ? originalName.trim() : originalName;
    newName = newName ? newName.trim() : newName;

    if (!libraryPath || !fs.existsSync(libraryPath)) {
      return { success: false, error: "Save library folder does not exist" };
    }

    if (!originalName) {
      return { success: false, error: "Original save name missing" };
    }

    const sourcePath = path.join(libraryPath, originalName);

    const ext = path.extname(originalName);
    const base = path.basename(originalName, ext);

    let candidateName = `${base}_copy${ext}`;
    let counter = 1;

    while (fs.existsSync(path.join(libraryPath, candidateName))) {
      candidateName = `${base}_copy${counter}${ext}`;
      counter++;
    }

    const targetPath = path.join(libraryPath, candidateName);

    if (!fs.existsSync(sourcePath)) {
      return { success: false, error: "Original save does not exist" };
    }

    if (fs.existsSync(targetPath)) {
      return { success: false, error: "A save with that name already exists" };
    }

    fs.copyFileSync(sourcePath, targetPath);

    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

/**
 * Delete Save:
 * Removes a save file from the save library
 */
ipcMain.handle("delete-save", async (event, libraryPath, saveName) => {
  try {
    // Sanitize inputs
    libraryPath = libraryPath ? libraryPath.replace(/^['\"]|['\"]$/g, "").trim() : libraryPath;
    saveName = saveName ? saveName.trim() : saveName;

    if (!libraryPath || !fs.existsSync(libraryPath)) {
      return { success: false, error: "Save library folder does not exist" };
    }

    if (!saveName) {
      return { success: false, error: "No save selected" };
    }

    const targetPath = path.join(libraryPath, saveName);

    if (!fs.existsSync(targetPath)) {
      return { success: false, error: "Save does not exist" };
    }

    fs.unlinkSync(targetPath);

    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});
/* Rename Save */
ipcMain.handle("rename-save", async (event, libraryPath, oldName, newName) => {
  try {
    libraryPath = libraryPath ? libraryPath.replace(/^['"]|['"]$/g, "").trim() : libraryPath;
    oldName = oldName ? oldName.trim() : oldName;
    newName = newName ? newName.trim() : newName;

    if (!libraryPath || !fs.existsSync(libraryPath)) {
      return { success: false, error: "Save library folder does not exist" };
    }

    if (!oldName || !newName) {
      return { success: false, error: "Invalid save name" };
    }

    const oldPath = path.join(libraryPath, oldName);
    const ext = path.extname(oldName);

    // Preserve extension
    if (!path.extname(newName)) {
      newName = newName + ext;
    }

    const newPath = path.join(libraryPath, newName);

    if (!fs.existsSync(oldPath)) {
      return { success: false, error: "Original save does not exist" };
    }

    if (fs.existsSync(newPath)) {
      return { success: false, error: "A save with that name already exists" };
    }

    fs.renameSync(oldPath, newPath);

    return { success: true, newName };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

/**
 * Get Pokémon list (local JSON)
 */
ipcMain.handle("get-pokemon", async () => {
  try {
    if (!fs.existsSync(pokemonFile)) {
      return { success: false, error: "Pokémon data not found." };
    }

    return { success: true, list: readJson(pokemonFile, []) };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

/**
 * Get sprite mapping
 */
ipcMain.handle("get-save-sprites", async () => {
  try {
    if (!fs.existsSync(spriteFile)) {
      return { success: true, data: {} };
    }

    return { success: true, data: readJson(spriteFile, {}) };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

/**
 * Set sprite for save
 */
ipcMain.handle("set-save-sprite", async (event, saveName, pokemonId) => {
  try {
    const data = readJson(spriteFile, {});

    data[saveName] = pokemonId;

    writeJson(spriteFile, data);

    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

/**
 * Get saved settings
 */
ipcMain.handle("get-settings", async () => {
  try {
    if (!fs.existsSync(settingsFile)) {
      const defaults = createDefaultSettings();
      return { success: true, data: defaults };
    }

    const normalized = normalizeSettings(readJson(settingsFile, {}));
    writeJson(settingsFile, normalized);
    return { success: true, data: normalized };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

/**
 * Save settings
 */
ipcMain.handle("set-settings", async (event, newSettings) => {
  try {
    const normalized = normalizeSettings(newSettings);
    writeJson(settingsFile, normalized);
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

registerIpcHandler("get-soullink", saveName => ({
  success: true,
  data: readTracker(soulLinkDir, saveName)
}));

registerIpcHandler("enable-soullink", saveName => ({
  success: true,
  data: enableTracker(soulLinkDir, saveName, "pairs")
}));

registerIpcHandler("set-soullink", (saveName, data) => {
  writeTracker(soulLinkDir, saveName, data);
  return { success: true };
});

registerIpcHandler("addSoullinkPair", (saveName, pair) => {
  addTrackerEntry(soulLinkDir, saveName, "pairs", pair, "Soul Link not enabled for this save.");
  return { success: true };
});

registerIpcHandler("deleteSoullinkPair", (saveName, pairId) => {
  deleteTrackerEntry(soulLinkDir, saveName, "pairs", pairId, "Soul Link file not found.");
  return { success: true };
});

registerIpcHandler("moveSoullinkPair", (saveName, pairId, status) => {
  moveTrackerEntry(soulLinkDir, saveName, "pairs", pairId, status, {
    missingFileError: "Soul Link file not found.",
    missingEntryError: "Pair not found."
  });
  return { success: true };
});

registerIpcHandler("updateSoullinkPair", (saveName, pairId, updates) => {
  const pair = updateSoulLinkPairFile(
    getTrackerPath(soulLinkDir, saveName),
    pairId,
    updates,
    readJson(pokemonFile, [])
  );
  return { success: true, pair };
});

registerIpcHandler("get-nuzlocke", saveName => ({
  success: true,
  data: readTracker(nuzlockeDir, saveName)
}));

registerIpcHandler("enable-nuzlocke", saveName => ({
  success: true,
  data: enableTracker(nuzlockeDir, saveName, "pokemon")
}));

registerIpcHandler("set-nuzlocke", (saveName, data) => {
  writeTracker(nuzlockeDir, saveName, data);
  return { success: true };
});

registerIpcHandler("addNuzlockePokemon", (saveName, pokemon) => {
  addTrackerEntry(nuzlockeDir, saveName, "pokemon", pokemon, "Nuzlocke not enabled for this save.");
  return { success: true };
});

registerIpcHandler("deleteNuzlockePokemon", (saveName, pokemonId) => {
  deleteTrackerEntry(nuzlockeDir, saveName, "pokemon", pokemonId, "Nuzlocke file not found.");
  return { success: true };
});

registerIpcHandler("moveNuzlockePokemon", (saveName, pokemonId, status) => {
  moveTrackerEntry(nuzlockeDir, saveName, "pokemon", pokemonId, status, {
    missingFileError: "Nuzlocke file not found.",
    missingEntryError: "Pokemon not found."
  });
  return { success: true };
});
