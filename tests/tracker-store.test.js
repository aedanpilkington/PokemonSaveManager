const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const {
  addTrackerEntry,
  deleteTrackerEntry,
  enableTracker,
  moveTrackerEntry,
  readTracker
} = require("../lib/trackerStore");

function withTemporaryDirectory(callback) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "citra-tracker-"));
  try {
    return callback(directory);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

test("shared tracker operations support Soul Link pair lifecycle", () => {
  withTemporaryDirectory(directory => {
    assert.deepEqual(enableTracker(directory, "run", "pairs"), {
      enabled: true,
      pairs: []
    });

    addTrackerEntry(directory, "run", "pairs", {
      location: "Starter",
      player1: "Pikachu",
      player2: "Eevee",
      status: "PARTY"
    });

    const [pair] = readTracker(directory, "run").pairs;
    assert.equal(pair.status, "party");

    moveTrackerEntry(directory, "run", "pairs", pair.id, "DEAD", {
      missingFileError: "missing file",
      missingEntryError: "missing pair"
    });
    assert.equal(readTracker(directory, "run").pairs[0].status, "dead");

    deleteTrackerEntry(directory, "run", "pairs", pair.id, "missing file");
    assert.deepEqual(readTracker(directory, "run").pairs, []);
  });
});

test("shared tracker operations support Nuzlocke Pokémon and missing files", () => {
  withTemporaryDirectory(directory => {
    assert.equal(readTracker(directory, "missing"), null);
    assert.throws(
      () => addTrackerEntry(directory, "missing", "pokemon", {}, "not enabled"),
      /not enabled/
    );

    enableTracker(directory, "run", "pokemon");
    addTrackerEntry(directory, "run", "pokemon", {
      location: "Route 1",
      name: "Bulbasaur",
      status: "BOX"
    });

    assert.deepEqual(
      readTracker(directory, "run").pokemon.map(({ name, status }) => ({ name, status })),
      [{ name: "Bulbasaur", status: "box" }]
    );
  });
});
