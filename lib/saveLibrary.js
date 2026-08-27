const fs = require("fs");
const path = require("path");

function validateSaveName(value) {
  const saveName = String(value || "").trim();
  if (!saveName) throw new Error("Enter a name for the new save.");
  if (saveName === "." || saveName === ".." || path.basename(saveName) !== saveName) {
    throw new Error("Save names cannot contain folder paths.");
  }
  return saveName;
}

function importSaveFile(sourcePath, libraryPath, requestedName) {
  const saveName = validateSaveName(requestedName);
  if (!sourcePath || !fs.existsSync(sourcePath) || !fs.statSync(sourcePath).isFile()) {
    throw new Error("Choose a valid save file created by the game or emulator.");
  }
  if (!libraryPath || !fs.existsSync(libraryPath) || !fs.statSync(libraryPath).isDirectory()) {
    throw new Error("Set a valid primary save library in Settings first.");
  }

  const targetPath = path.join(libraryPath, saveName);
  if (fs.existsSync(targetPath)) {
    throw new Error("A save with that name already exists.");
  }

  fs.copyFileSync(sourcePath, targetPath);
  const stats = fs.statSync(targetPath);
  return {
    name: saveName,
    fullPath: targetPath,
    isDirectory: false,
    size: stats.size,
    mtime: stats.mtime
  };
}

module.exports = { importSaveFile, validateSaveName };
