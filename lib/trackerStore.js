const path = require("path");
const { ensureDirectory, readJson, writeJson } = require("./jsonStore");

function getTrackerPath(directoryPath, saveName) {
  return path.join(directoryPath, `${saveName}.json`);
}

function readTracker(directoryPath, saveName) {
  ensureDirectory(directoryPath);
  return readJson(getTrackerPath(directoryPath, saveName), null);
}

function writeTracker(directoryPath, saveName, data) {
  ensureDirectory(directoryPath);
  writeJson(getTrackerPath(directoryPath, saveName), data);
}

function enableTracker(directoryPath, saveName, collectionKey) {
  const data = readTracker(directoryPath, saveName) || {
    enabled: true,
    [collectionKey]: []
  };

  data.enabled = true;
  data[collectionKey] ||= [];
  writeTracker(directoryPath, saveName, data);
  return data;
}

function addTrackerEntry(directoryPath, saveName, collectionKey, entry, missingError) {
  const data = readTracker(directoryPath, saveName);
  if (!data) throw new Error(missingError);

  data[collectionKey] ||= [];
  data[collectionKey].push({
    id: Date.now().toString(),
    ...entry,
    status: entry.status.toLowerCase()
  });
  writeTracker(directoryPath, saveName, data);
}

function deleteTrackerEntry(directoryPath, saveName, collectionKey, entryId, missingError) {
  const data = readTracker(directoryPath, saveName);
  if (!data) throw new Error(missingError);

  data[collectionKey] ||= [];
  data[collectionKey] = data[collectionKey].filter(entry => entry.id !== entryId);
  writeTracker(directoryPath, saveName, data);
}

function moveTrackerEntry(
  directoryPath,
  saveName,
  collectionKey,
  entryId,
  newStatus,
  { missingFileError, missingEntryError }
) {
  const data = readTracker(directoryPath, saveName);
  if (!data) throw new Error(missingFileError);

  const entry = (data[collectionKey] || []).find(item => item.id === entryId);
  if (!entry) throw new Error(missingEntryError);

  entry.status = newStatus.toLowerCase();
  writeTracker(directoryPath, saveName, data);
}

module.exports = {
  addTrackerEntry,
  deleteTrackerEntry,
  enableTracker,
  getTrackerPath,
  moveTrackerEntry,
  readTracker,
  writeTracker
};
