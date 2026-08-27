const fs = require("fs");
const { readJson, writeJson } = require("./jsonStore");

const SOUL_LINK_STATUSES = new Set(["party", "box", "dead"]);

function requireText(value, fieldLabel) {
  const normalized = typeof value === "string" ? value.trim() : "";

  if (!normalized) {
    throw new Error(`${fieldLabel} is required.`);
  }

  return normalized;
}

function getCanonicalPokemonName(value, pokemonList) {
  const requestedName = requireText(value, "Pokémon");
  const pokemon = pokemonList.find(entry =>
    entry?.name?.toLowerCase() === requestedName.toLowerCase()
  );

  if (!pokemon) {
    throw new Error(`Unknown Pokémon: ${requestedName}`);
  }

  return pokemon.name;
}

function normalizeSoulLinkPairUpdate(currentPair, updates, pokemonList) {
  if (!updates || typeof updates !== "object" || Array.isArray(updates)) {
    throw new Error("Pair update is required.");
  }

  if (!Array.isArray(pokemonList) || pokemonList.length === 0) {
    throw new Error("Pokémon data not found.");
  }

  const status = requireText(updates.status ?? currentPair.status, "Status").toLowerCase();
  if (!SOUL_LINK_STATUSES.has(status)) {
    throw new Error("Status must be Party, Box, or Graveyard.");
  }

  return {
    ...currentPair,
    location: requireText(updates.location ?? currentPair.location, "Location"),
    player1: getCanonicalPokemonName(updates.player1 ?? currentPair.player1, pokemonList),
    player2: getCanonicalPokemonName(updates.player2 ?? currentPair.player2, pokemonList),
    status
  };
}

function updateSoulLinkPairFile(filePath, pairId, updates, pokemonList) {
  if (!fs.existsSync(filePath)) {
    throw new Error("Soul Link file not found.");
  }

  const data = readJson(filePath, null);
  if (!Array.isArray(data.pairs)) {
    throw new Error("Soul Link data is missing its pairs list.");
  }

  const pairIndex = data.pairs.findIndex(pair =>
    String(pair.id) === String(pairId)
  );

  if (pairIndex === -1) {
    throw new Error("Pair not found.");
  }

  const updatedPair = normalizeSoulLinkPairUpdate(
    data.pairs[pairIndex],
    updates,
    pokemonList
  );

  data.pairs[pairIndex] = updatedPair;
  writeJson(filePath, data);

  return updatedPair;
}

module.exports = {
  normalizeSoulLinkPairUpdate,
  updateSoulLinkPairFile
};
