const assert = require("node:assert/strict");
const test = require("node:test");
const { createDefaultSettings, normalizeSettings } = require("../lib/settings");

test("default settings contain every supported emulator and compatibility alias", () => {
  const settings = createDefaultSettings();
  assert.equal(settings.version, 2);
  assert.deepEqual(Object.keys(settings.emulators), ["citra", "melonds", "ryujinx"]);
  assert.equal(settings.emulators.citra.selectedGameKey, "oras");
  assert.equal(settings.libraryPath, settings.libraries.primarySaveLibrary);
  assert.equal(settings.darkMode, settings.theme.darkMode);
  assert.equal(settings.onboarding.hasSeenGuide, false);
});

test("normalization preserves current settings and fills nested defaults", () => {
  const settings = normalizeSettings({
    profile: { displayName: "Aedan", createdAt: "created" },
    theme: { darkMode: true },
    libraries: { primarySaveLibrary: "/saves" },
    emulators: {
      citra: {
        executablePath: "/Citra.app",
        selectedGameKey: "x_y",
        gameSaveLocations: { x_y: "/xy" },
        customGames: [{ name: "Custom", activeSavePath: "/custom" }]
      }
    },
    launcherEmulators: [{ name: "Citra", executablePath: "/Citra.app" }],
    onboarding: { hasSeenGuide: true }
  });

  assert.equal(settings.profile.displayName, "Aedan");
  assert.equal(settings.darkMode, true);
  assert.equal(settings.libraryPath, "/saves");
  assert.equal(settings.emulatorPath, "/xy");
  assert.equal(settings.emulators.citra.gameSaveLocations.oras, "");
  assert.equal(settings.emulators.citra.customGames[0].id, "custom-citra-game-1");
  assert.equal(settings.selectedLauncherEmulatorId, "emulator-1");
  assert.equal(settings.onboarding.hasSeenGuide, true);
});

test("normalization migrates legacy top-level settings", () => {
  const settings = normalizeSettings({
    accountName: "Legacy Player",
    darkMode: true,
    libraryPath: "/legacy-saves",
    citraExecutablePath: "/legacy-citra",
    citraSelectedGameKey: "oras"
  });

  assert.equal(settings.profile.displayName, "Legacy Player");
  assert.equal(settings.theme.darkMode, true);
  assert.equal(settings.libraries.primarySaveLibrary, "/legacy-saves");
  assert.equal(settings.emulators.citra.executablePath, "/legacy-citra");
});
