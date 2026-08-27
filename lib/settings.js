function createDefaultSettings() {
  return {
    version: 2,
    profile: { displayName: "", createdAt: new Date().toISOString() },
    onboarding: { hasSeenGuide: false },
    theme: { darkMode: false },
    libraries: { primarySaveLibrary: "" },
    emulators: {
      citra: {
        displayName: "Citra",
        executablePath: "",
        activeSavePath: "",
        selectedGameKey: "oras",
        gameSaveLocations: { oras: "", x_y: "", sun_moon: "", ultra_sun_moon: "" },
        customGames: []
      },
      melonds: {
        displayName: "melonDS",
        executablePath: "",
        activeSavePath: "",
        gameSaveLocations: {}
      },
      ryujinx: {
        displayName: "Ryujinx",
        executablePath: "",
        activeSavePath: "",
        gameSaveLocations: {}
      }
    },
    games: {},
    saves: {},
    launcherEmulators: [],
    selectedLauncherEmulatorId: "",
    darkMode: false,
    libraryPath: "",
    emulatorPath: ""
  };
}

function normalizeEmulator(settings, defaults, emulatorId) {
  const configured = settings?.emulators?.[emulatorId] || {};
  return {
    ...defaults,
    ...configured,
    gameSaveLocations: {
      ...defaults.gameSaveLocations,
      ...(configured.gameSaveLocations || {})
    }
  };
}

function normalizeSettings(settings = {}) {
  const defaults = createDefaultSettings();
  const darkMode = settings?.theme?.darkMode ?? settings.darkMode ?? false;
  const libraryPath =
    settings?.libraries?.primarySaveLibrary ?? settings.libraryPath ?? "";
  const selectedGameKey =
    settings?.emulators?.citra?.selectedGameKey ?? settings.citraSelectedGameKey ?? "oras";
  const gameSaveLocations = {
    ...defaults.emulators.citra.gameSaveLocations,
    ...(settings?.emulators?.citra?.gameSaveLocations || {})
  };
  const activeSavePath =
    settings?.emulators?.citra?.activeSavePath ??
    gameSaveLocations[selectedGameKey] ??
    settings.emulatorPath ??
    "";
  const customGames = Array.isArray(settings?.emulators?.citra?.customGames)
    ? settings.emulators.citra.customGames
      .filter(game => game?.name)
      .map((game, index) => ({
        id: game.id || `custom-citra-game-${index + 1}`,
        name: game.name,
        activeSavePath: game.activeSavePath || ""
      }))
    : [];
  const launcherEmulators = Array.isArray(settings.launcherEmulators)
    ? settings.launcherEmulators
      .filter(emulator => emulator && (emulator.name || emulator.executablePath))
      .map((emulator, index) => ({
        id: emulator.id || `emulator-${index + 1}`,
        name: emulator.name || `Emulator ${index + 1}`,
        executablePath: emulator.executablePath || ""
      }))
    : [];

  return {
    ...defaults,
    ...settings,
    version: 2,
    profile: {
      ...defaults.profile,
      ...(settings.profile || {}),
      createdAt: settings?.profile?.createdAt || settings.createdAt || defaults.profile.createdAt,
      displayName: settings?.profile?.displayName ?? settings.accountName ?? ""
    },
    onboarding: {
      ...defaults.onboarding,
      ...(settings.onboarding || {})
    },
    theme: { ...defaults.theme, ...(settings.theme || {}), darkMode },
    libraries: {
      ...defaults.libraries,
      ...(settings.libraries || {}),
      primarySaveLibrary: libraryPath
    },
    emulators: {
      ...defaults.emulators,
      ...(settings.emulators || {}),
      citra: {
        ...defaults.emulators.citra,
        ...(settings?.emulators?.citra || {}),
        executablePath:
          settings?.emulators?.citra?.executablePath ?? settings.citraExecutablePath ?? "",
        selectedGameKey,
        activeSavePath,
        gameSaveLocations,
        customGames
      },
      melonds: normalizeEmulator(settings, defaults.emulators.melonds, "melonds"),
      ryujinx: normalizeEmulator(settings, defaults.emulators.ryujinx, "ryujinx")
    },
    games: { ...defaults.games, ...(settings.games || {}) },
    saves: { ...defaults.saves, ...(settings.saves || {}) },
    launcherEmulators,
    selectedLauncherEmulatorId:
      settings.selectedLauncherEmulatorId || launcherEmulators[0]?.id || "",
    darkMode,
    libraryPath,
    emulatorPath: activeSavePath
  };
}

module.exports = { createDefaultSettings, normalizeSettings };
