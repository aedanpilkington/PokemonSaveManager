const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const projectRoot = path.resolve(__dirname, "..");
const packageJson = require("../package.json");
const mainSource = fs.readFileSync(path.join(projectRoot, "main.js"), "utf8");

test("bundled data contains only non-personal Pokémon reference data", () => {
  const bundledFiles = fs.readdirSync(path.join(projectRoot, "data")).sort();
  assert.deepEqual(bundledFiles, ["pokemon.json"]);
  assert.doesNotMatch(mainSource, /\/Users\//);
});

test("runtime state is stored in Electron user data rather than the application bundle", () => {
  assert.match(mainSource, /app\.getPath\("userData"\)/);
  assert.match(mainSource, /const runtimeDataDir/);
  assert.match(mainSource, /const bundledDataDir/);
});

test("distribution configuration excludes tests, saves, and personal runtime state", () => {
  const files = packageJson.build.files;
  assert.ok(files.includes("data/pokemon.json"));
  assert.ok(files.includes("!tests/**/*"));
  assert.ok(files.includes("!data/settings.json"));
  assert.ok(files.includes("!data/NuzlockeData/**/*"));
  assert.ok(files.includes("!data/SoulLinkData/**/*"));
  assert.equal(packageJson.build.directories.output, "release");
});

test("renamed builds keep private data separate and migrate legacy app data", () => {
  assert.equal(packageJson.name, "pokemon-save-manager");
  assert.equal(packageJson.productName, "Pokemon Save Manager");
  assert.equal(packageJson.build.appId, "com.pokemonsavemanager.desktop");
  assert.match(mainSource, /app\.getPath\("appData"\), "Citra Save Manager", "data"/);
  assert.match(mainSource, /app\.getPath\("appData"\), "citrasavemanager", "data"/);
  assert.match(mainSource, /legacySources/);
});
