const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const projectRoot = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(projectRoot, "app/index.html"), "utf8");
const css = fs.readFileSync(path.join(projectRoot, "app/global.css"), "utf8");
const renderer = fs.readFileSync(path.join(projectRoot, "app/renderer.js"), "utf8");

function getScreenMarkup(id) {
  const start = html.indexOf(`<div id="${id}"`);
  assert.notEqual(start, -1, `expected ${id} in the app markup`);

  const nextScreen = html.indexOf('<div id="screen-', start + 1);
  return html.slice(start, nextScreen === -1 ? html.length : nextScreen);
}

test("shared form sizing prevents inputs and selects from overlapping their grid cells", () => {
  assert.match(
    css,
    /\*,\s*\*::before,\s*\*::after\s*{[^}]*box-sizing:\s*border-box;/s
  );
  assert.match(
    css,
    /input,\s*select,\s*textarea\s*{[^}]*min-width:\s*0;[^}]*max-width:\s*100%;/s
  );
  assert.match(
    css,
    /\.screen-select-layout\s*{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\);/s,
    "single-panel add and edit pages should not reserve an empty side column"
  );
  assert.match(
    css,
    /\.sprite-picker\s*{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\);/s,
    "the narrow save-details panel should stack sprite search and apply controls"
  );
});

test("Soul Link and Nuzlocke keep a one-column Party beside a three-column Box", () => {
  for (const screenId of ["screen-soullink", "screen-nuzlocke"]) {
    const screen = getScreenMarkup(screenId);
    assert.ok(
      screen.indexOf("soullink-party-area") < screen.indexOf("soullink-box-area"),
      `${screenId} should put Party before Box`
    );
  }

  assert.match(
    css,
    /\.soullink-layout\s*{[^}]*grid-template-columns:\s*minmax\(280px,\s*340px\)\s+minmax\(0,\s*1fr\);[^}]*grid-template-areas:\s*"party box";/s
  );
  assert.match(css, /\.soullink-box-grid\s*{[^}]*repeat\(3,\s*minmax\(0,\s*1fr\)\)/s);
  assert.match(css, /\.nuzlocke-box-grid\s*{[^}]*repeat\(3,\s*minmax\(0,\s*1fr\)\)/s);
  assert.match(css, /\.soullink-party-grid\s*{[^}]*flex-direction:\s*column/s);
  assert.match(css, /\.nuzlocke-party-grid\s*{[^}]*flex-direction:\s*column/s);
  assert.match(renderer, /const defaultBoxRows\s*=\s*4;/);
  assert.match(renderer, /const defaultBoxSlots\s*=\s*boxColumnCount\s*\*\s*defaultBoxRows;/);
  assert.match(renderer, /Math\.ceil\(itemCount\s*\/\s*boxColumnCount\)\s*\*\s*boxColumnCount/);
});

test("manager actions are visible and Edit and Graveyard use separate destinations", () => {
  const soulLink = getScreenMarkup("screen-soullink");
  const nuzlocke = getScreenMarkup("screen-nuzlocke");

  assert.ok(
    soulLink.indexOf("soullink-footer") < soulLink.indexOf("soullink-layout"),
    "Soul Link actions should be above the potentially long manager content"
  );
  assert.ok(
    nuzlocke.indexOf("soullink-footer") < nuzlocke.indexOf("soullink-layout"),
    "Nuzlocke actions should be above the potentially long manager content"
  );
  assert.match(soulLink, /id="soullinkEditPairs"[^>]*>Edit Pairs</);
  assert.match(soulLink, /id="soullinkGraveyard"[^>]*>Graveyard</);
  assert.match(nuzlocke, /id="nuzlockeEditPokemon"[^>]*>Edit Pokémon</);
  assert.match(nuzlocke, /id="nuzlockeGraveyard"[^>]*>Graveyard</);

  assert.match(html, /id="screen-soullink-graveyard"/);
  assert.match(html, /id="soullinkGraveyardGrid"\s+class="graveyard-grid"/);
  assert.match(html, /id="screen-nuzlocke-graveyard"/);
  assert.match(html, /id="nuzlockeGraveyardGrid"\s+class="graveyard-grid"/);
  assert.match(css, /\.graveyard-grid\s*{[^}]*repeat\(5,\s*minmax\(0,\s*1fr\)\)/s);
  assert.match(renderer, /function buildSoulLinkGraveyard\(\)/);
  assert.match(renderer, /function buildNuzlockeGraveyard\(\)/);
});

test("Edit lists group entries in Party, Box, then Graveyard order", () => {
  assert.match(
    renderer,
    /const managerStatusOrder\s*=\s*{\s*party:\s*0,\s*box:\s*1,\s*dead:\s*2\s*}/
  );
  assert.match(renderer, /sortByManagerStatus\(\(nuzlockeData\?\.pokemon/);
  assert.match(renderer, /sortByManagerStatus\(\(soulLinkData\?\.pairs/);
  assert.match(renderer, /appendEditStatusHeading\(list,\s*entry\.status\)/);
  assert.match(renderer, /appendEditStatusHeading\(list,\s*pair\.status\)/);
});

test("active save title and manager scrollbars have visible breathing room", () => {
  assert.match(css, /#activeSaveTitle\s*{[^}]*margin:\s*0\s+56px;/s);
  assert.match(css, /#screen-soullink[^}]*scrollbar-gutter:\s*stable/s);
});

test("screen navigation resets stale vertical and horizontal scroll positions", () => {
  assert.match(
    renderer,
    /nextScreen\.scrollTo\(\{\s*top:\s*0,\s*left:\s*0,\s*behavior:\s*"auto"\s*}\);/s
  );
});

test("every home game exposes the managed Add Save workflow", () => {
  assert.match(renderer, /class="home-add-save secondary">Add Save</);
  assert.match(html, /id="newSaveDialog"\s+class="app-dialog"/);
  assert.match(html, /id="newSaveNameInput"/);
  assert.match(html, /id="newSaveSourceInput"/);
  assert.match(renderer, /window\.api\.selectSaveFile\(\)/);
  assert.match(renderer, /window\.api\.importSave\(/);
  assert.match(renderer, /game\.name\.replace\(\/\\s\*\\\/\\s\*\/g,\s*" - "\)/);
  assert.match(renderer, /platformKey:\s*newSaveTarget\.platformKey/);
  assert.match(renderer, /gameId:\s*newSaveTarget\.game\.id/);
});

test("secondary pages use a consistent back arrow", () => {
  const secondaryScreens = [
    "screen-library",
    "screen-emulator",
    "screen-select",
    "screen-active",
    "screen-nuzlocke",
    "screen-soullink",
    "screen-soullink-graveyard",
    "screen-nuzlocke-graveyard",
    "screen-addnuzlocke",
    "screen-addpair",
    "screen-editnuzlocke",
    "screen-editpairs"
  ];

  secondaryScreens.forEach(screenId => {
    assert.match(getScreenMarkup(screenId), /class="page-back-button secondary"/);
  });
  assert.match(html, /id="settingsBack"\s+class="page-back-button secondary"/);
});

test("settings lead with setup, saving, and first-run guidance", () => {
  const settingsStart = html.indexOf('<section id="panelSettings"');
  const settingsEnd = html.indexOf("</section>", settingsStart);
  const settings = html.slice(settingsStart, settingsEnd);

  assert.ok(settings.indexOf('id="saveMainSettings"') < settings.indexOf('class="settings-grid"'));
  assert.ok(settings.indexOf('id="settingsSaveLibraryCard"') < settings.indexOf('id="settingsRoutesCard"'));
  assert.match(html, /id="setupGuideDialog"/);
  assert.match(renderer, /hasSeenGuide/);
  assert.match(renderer, /manageOption\.value = "__manage__"/);
  assert.match(renderer, /openSettings\(\{ returnScreen: "screen-active", focusId: "settingsEmulatorsCard" }\)/);
});
