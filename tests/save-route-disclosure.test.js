const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const projectRoot = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(projectRoot, "app/index.html"), "utf8");
const css = fs.readFileSync(path.join(projectRoot, "app/global.css"), "utf8");
const renderer = fs.readFileSync(path.join(projectRoot, "app/renderer.js"), "utf8");

function getRouteDisclosureMarkup() {
  return html.match(
    /<details\s+id="saveGameAssignmentRouteDetails"[\s\S]*?<\/details>/
  )?.[0];
}

test("active route uses a closed native disclosure with accessible controls", () => {
  const disclosure = getRouteDisclosureMarkup();

  assert.ok(disclosure, "expected the active-route details element");
  assert.doesNotMatch(
    disclosure.match(/^<details[^>]*>/)?.[0] || "",
    /\sopen(?:\s|=|>)/,
    "the route should be collapsed by default"
  );
  assert.match(
    disclosure,
    /<summary\s+aria-controls="saveGameAssignmentRouteContent">/,
    "the native summary should identify the content it controls"
  );
  assert.match(
    disclosure,
    /class="save-assignment-route-icon"[\s\S]*?aria-hidden="true"/,
    "the decorative arrow should be hidden from assistive technology"
  );
  assert.match(
    disclosure,
    /id="saveGameAssignmentRouteContent"[\s\S]*?id="saveGameAssignmentRoute"/,
    "the live route value should be inside the disclosed content"
  );
});

test("route rendering re-collapses the disclosure for each save or game", () => {
  assert.match(
    renderer,
    /saveGameAssignmentRouteDetails\.open\s*=\s*false/,
    "rendering a route should restore the compact state"
  );
});

test("expanded paths wrap and scroll without widening the details panel", () => {
  assert.match(
    css,
    /\.save-assignment-route-content\s*{[^}]*max-height:[^;}]+;[^}]*overflow:\s*auto;[^}]*overflow-wrap:\s*anywhere;/s
  );
  assert.match(
    css,
    /\.save-assignment-route\[open\]\s+\.save-assignment-route-icon\s*{[^}]*rotate\(180deg\)/s,
    "the downward disclosure arrow should rotate when expanded"
  );
  assert.match(
    css,
    /\.save-assignment-route\s+summary:focus-visible\s*{[^}]*outline:/s,
    "keyboard focus should remain visible"
  );
});
