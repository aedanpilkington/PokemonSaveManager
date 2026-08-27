const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { importSaveFile, validateSaveName } = require("../lib/saveLibrary");

function withTemporaryDirectory(callback) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "citra-library-"));
  try {
    return callback(directory);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

test("imports a game-created save into the managed library without changing its bytes", () => {
  withTemporaryDirectory(root => {
    const library = path.join(root, "library");
    const source = path.join(root, "main");
    fs.mkdirSync(library);
    fs.writeFileSync(source, Buffer.from([0, 1, 2, 3, 255]));

    const entry = importSaveFile(source, library, "Scarlet Nuzlocke");
    assert.equal(entry.name, "Scarlet Nuzlocke");
    assert.deepEqual(fs.readFileSync(entry.fullPath), fs.readFileSync(source));
  });
});

test("refuses unsafe names, folders, and accidental overwrites", () => {
  assert.throws(() => validateSaveName("../outside"), /folder paths/);

  withTemporaryDirectory(root => {
    const library = path.join(root, "library");
    const sourceFolder = path.join(root, "source-folder");
    fs.mkdirSync(library);
    fs.mkdirSync(sourceFolder);
    fs.writeFileSync(path.join(library, "Existing"), "old");

    assert.throws(
      () => importSaveFile(sourceFolder, library, "New Save"),
      /valid save file/
    );
    assert.throws(
      () => importSaveFile(path.join(library, "Existing"), library, "Existing"),
      /already exists/
    );
  });
});
