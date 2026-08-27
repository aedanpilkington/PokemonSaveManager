const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");

const {
  normalizeSoulLinkPairUpdate,
  updateSoulLinkPairFile
} = require("../lib/soulLinkStore");

const pokemonList = [
  { id: 1, name: "Bulbasaur" },
  { id: 2, name: "Ivysaur" },
  { id: 3, name: "Venusaur" },
  { id: 4, name: "Charmander" },
  { id: 5, name: "Charmeleon" }
];

function createSoulLinkFile(t, data) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "citra-soullink-test-"));
  const filePath = path.join(directory, "test-save.json");
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));

  t.after(() => {
    fs.rmSync(directory, { recursive: true, force: true });
  });

  return filePath;
}

test("updates both Pokémon and status while preserving pair metadata", t => {
  const filePath = createSoulLinkFile(t, {
    enabled: true,
    pairs: [{
      id: "pair-1",
      location: "Starter",
      player1: "Bulbasaur",
      player2: "Charmander",
      status: "party",
      note: "keep this"
    }]
  });

  const updatedPair = updateSoulLinkPairFile(
    filePath,
    "pair-1",
    {
      location: "  Route 2  ",
      player1: "ivysaur",
      player2: "CHARMELEON",
      status: "dead"
    },
    pokemonList
  );

  assert.deepEqual(updatedPair, {
    id: "pair-1",
    location: "Route 2",
    player1: "Ivysaur",
    player2: "Charmeleon",
    status: "dead",
    note: "keep this"
  });

  const persisted = JSON.parse(fs.readFileSync(filePath, "utf8"));
  assert.deepEqual(persisted.pairs[0], updatedPair);
  assert.equal(persisted.enabled, true);
});

test("preserves status when an edit only corrects a species", () => {
  const currentPair = {
    id: "pair-2",
    location: "Route 1",
    player1: "Bulbasaur",
    player2: "Charmander",
    status: "box"
  };

  const updatedPair = normalizeSoulLinkPairUpdate(
    currentPair,
    { player1: "Venusaur" },
    pokemonList
  );

  assert.equal(updatedPair.player1, "Venusaur");
  assert.equal(updatedPair.status, "box");
  assert.equal(currentPair.player1, "Bulbasaur");
});

test("rejects an unknown Pokémon without changing the saved file", t => {
  const filePath = createSoulLinkFile(t, {
    enabled: true,
    pairs: [{
      id: "pair-3",
      location: "Route 3",
      player1: "Bulbasaur",
      player2: "Charmander",
      status: "party"
    }]
  });
  const before = fs.readFileSync(filePath, "utf8");

  assert.throws(
    () => updateSoulLinkPairFile(
      filePath,
      "pair-3",
      { player1: "Missingno" },
      pokemonList
    ),
    /Unknown Pokémon: Missingno/
  );
  assert.equal(fs.readFileSync(filePath, "utf8"), before);
});

test("rejects invalid statuses and missing pairs", t => {
  const filePath = createSoulLinkFile(t, {
    enabled: true,
    pairs: [{
      id: "pair-4",
      location: "Route 4",
      player1: "Bulbasaur",
      player2: "Charmander",
      status: "party"
    }]
  });

  assert.throws(
    () => updateSoulLinkPairFile(
      filePath,
      "pair-4",
      { status: "daycare" },
      pokemonList
    ),
    /Status must be Party, Box, or Graveyard/
  );

  assert.throws(
    () => updateSoulLinkPairFile(
      filePath,
      "does-not-exist",
      { player1: "Ivysaur" },
      pokemonList
    ),
    /Pair not found/
  );
});
