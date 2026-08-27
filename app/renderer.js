window.addEventListener("DOMContentLoaded", () => {

  const libraryInput = document.getElementById("libraryInput");
  const emulatorInput = document.getElementById("emulatorInput");
  const libraryNext = document.getElementById("libraryNext");
  const emulatorNext = document.getElementById("emulatorNext");
  const mainLibraryInput = document.getElementById("mainLibraryInput");
  const citraExecutableInput = document.getElementById("citraExecutableInput");
  const profileNameInput = document.getElementById("profileNameInput");
  const citraOrasSaveInput = document.getElementById("citraOrasSaveInput");
  const citraXySaveInput = document.getElementById("citraXySaveInput");
  const citraSunMoonSaveInput = document.getElementById("citraSunMoonSaveInput");
  const citraUsumSaveInput = document.getElementById("citraUsumSaveInput");
  const customCitraGameNameInput = document.getElementById("customCitraGameNameInput");
  const customCitraGamePathInput = document.getElementById("customCitraGamePathInput");
  const emulatorNameInput = document.getElementById("emulatorNameInput");
  const emulatorExecutableInput = document.getElementById("emulatorExecutableInput");
  const activeEmulatorSelect = document.getElementById("activeEmulatorSelect");
  const startEmulatorButton = document.getElementById("startEmulatorButton");
  const saveGameAssignmentSelect = document.getElementById("saveGameAssignmentSelect");
  const saveGameAssignmentRouteDetails = document.getElementById("saveGameAssignmentRouteDetails");
  const newSaveDialog = document.getElementById("newSaveDialog");
  const newSaveForm = document.getElementById("newSaveForm");
  const newSaveNameInput = document.getElementById("newSaveNameInput");
  const newSaveSourceInput = document.getElementById("newSaveSourceInput");
  const newSaveContext = document.getElementById("newSaveContext");
  const newSaveStatus = document.getElementById("newSaveStatus");
  const setupGuideDialog = document.getElementById("setupGuideDialog");
  const settingsSaveStatus = document.getElementById("settingsSaveStatus");
  let selectedLibraryPath = "";
  let selectedEmulatorPath = "";
  let selectedSavePath = null;
  let selectedSaveName = null;

  let pokemonList = [];
  let filteredPokemon = [];
  let selectedPokemonId = null;
  let spriteMap = {};
  let appSettings = {};
  let currentEntries = [];
  let homeLibraryEntries = [];
  let newSaveTarget = null;
  let settingsReturnScreen = null;

  let soulLinkData = null;
  let nuzlockeData = null;
  let selectedEditPairIds = new Set();
  let editingPairId = null;
  let editPairsFilter = "all";
  let selectedNuzlockeIds = new Set();
  let editNuzlockeFilter = "all";
  const pokemonTypeCache = new Map();
  const pokemonTypeRequests = new Map();
  const darkModeToggles = Array.from(document.querySelectorAll(".dark-mode-toggle"));
  const dashboardPanels = {
    home: document.getElementById("panelHome"),
    settings: document.getElementById("panelSettings")
  };

  const citraGameLabels = {
    oras: "Omega Ruby / Alpha Sapphire",
    x_y: "X / Y",
    sun_moon: "Sun / Moon",
    ultra_sun_moon: "Ultra Sun / Ultra Moon"
  };
  const platformGameCatalog = {
    citra: [
      { id: "oras", name: "Omega Ruby / Alpha Sapphire", release: "Nintendo 3DS" },
      { id: "x_y", name: "X / Y", release: "Nintendo 3DS" },
      { id: "sun_moon", name: "Sun / Moon", release: "Nintendo 3DS" },
      { id: "ultra_sun_moon", name: "Ultra Sun / Ultra Moon", release: "Nintendo 3DS" }
    ],
    melonds: [
      { id: "diamond_pearl", name: "Diamond / Pearl", release: "Nintendo DS" },
      { id: "platinum", name: "Platinum", release: "Nintendo DS" },
      { id: "heartgold_soulsilver", name: "HeartGold / SoulSilver", release: "Nintendo DS" },
      { id: "black_white", name: "Black / White", release: "Nintendo DS" },
      { id: "black_2_white_2", name: "Black 2 / White 2", release: "Nintendo DS" }
    ],
    ryujinx: [
      { id: "lets_go", name: "Let's Go Pikachu / Eevee", release: "Nintendo Switch" },
      { id: "sword_shield", name: "Sword / Shield", release: "Nintendo Switch" },
      { id: "brilliant_diamond_shining_pearl", name: "Brilliant Diamond / Shining Pearl", release: "Nintendo Switch" },
      { id: "legends_arceus", name: "Legends: Arceus", release: "Nintendo Switch" },
      { id: "scarlet_violet", name: "Scarlet / Violet", release: "Nintendo Switch" }
    ]
  };
  const dashboardNavButtons = {
    settings: document.getElementById("navSettings")
  };

  // Load Pokémon list (Gen 1–7)
  async function loadPokemon() {
    const result = await window.api.getPokemon();
    if (result.success) {
      pokemonList = result.list;
    } else {
      console.error(result.error);
    }
  }

  loadPokemon();

  async function loadSpriteMap() {
    const result = await window.api.getSaveSprites();
    if (result.success) {
      spriteMap = result.data;
      renderHomeGameLibrary();
    }
  }

  loadSpriteMap();

  async function loadSettings() {
    const result = await window.api.getSettings();
    if (result.success) {
      appSettings = result.data;
      const isDarkMode = appSettings?.theme?.darkMode ?? appSettings.darkMode;
      const libraryPath =
        appSettings?.libraries?.primarySaveLibrary ?? appSettings.libraryPath;
      const emulatorPath = getCurrentCitraActivePath(appSettings);

      applyTheme(Boolean(isDarkMode));

      if (libraryPath) {
        libraryInput.value = libraryPath;
        selectedLibraryPath = libraryPath;
        validateLibraryInput();
      }

      if (emulatorPath) {
        emulatorInput.value = emulatorPath;
        selectedEmulatorPath = emulatorPath;
        validateEmulatorInput();
      }

      syncMainSettingsUI();

      if (appSettings?.onboarding?.hasSeenGuide) {
        setMainPanel("home");
        showScreen("screen-main");
      }
    }
  }

  loadSettings();

  function applyTheme(isDarkMode) {
    document.body.classList.toggle("dark-mode", isDarkMode);
    darkModeToggles.forEach(toggle => {
      toggle.checked = isDarkMode;
    });
  }

  async function persistSettings(nextSettings) {
    const nextDarkMode =
      nextSettings.darkMode ??
      nextSettings?.theme?.darkMode ??
      appSettings?.theme?.darkMode ??
      appSettings.darkMode ??
      false;

    const nextLibraryPath =
      nextSettings.libraryPath ??
      nextSettings?.libraries?.primarySaveLibrary ??
      appSettings?.libraries?.primarySaveLibrary ??
      appSettings.libraryPath ??
      "";

    const nextCitraSelectedGameKey =
      nextSettings?.emulators?.citra?.selectedGameKey ??
      appSettings?.emulators?.citra?.selectedGameKey ??
      "oras";

    const nextCitraGameSaveLocations = {
      ...(appSettings?.emulators?.citra?.gameSaveLocations || {}),
      ...(nextSettings?.emulators?.citra?.gameSaveLocations || {})
    };
    const nextCitraCustomGames =
      nextSettings?.emulators?.citra?.customGames ??
      appSettings?.emulators?.citra?.customGames ??
      [];

    const nextCitraActiveSavePath =
      nextSettings.emulatorPath ??
      nextSettings?.emulators?.citra?.activeSavePath ??
      nextCitraGameSaveLocations[nextCitraSelectedGameKey] ??
      appSettings?.emulators?.citra?.activeSavePath ??
      appSettings.emulatorPath ??
      "";

    const nextCitraExecutablePath =
      nextSettings?.emulators?.citra?.executablePath ??
      appSettings?.emulators?.citra?.executablePath ??
      "";

    const nextProfileDisplayName =
      nextSettings?.profile?.displayName ??
      appSettings?.profile?.displayName ??
      "";

    appSettings = {
      ...appSettings,
      ...nextSettings,
      theme: {
        ...(appSettings.theme || {}),
        ...(nextSettings.theme || {}),
        darkMode: nextDarkMode
      },
      libraries: {
        ...(appSettings.libraries || {}),
        ...(nextSettings.libraries || {}),
        primarySaveLibrary: nextLibraryPath
      },
      emulators: {
        ...(appSettings.emulators || {}),
        ...(nextSettings.emulators || {}),
        citra: {
          ...(appSettings?.emulators?.citra || {}),
          ...(nextSettings?.emulators?.citra || {}),
          selectedGameKey: nextCitraSelectedGameKey,
          activeSavePath: nextCitraActiveSavePath,
          executablePath: nextCitraExecutablePath,
          gameSaveLocations: nextCitraGameSaveLocations,
          customGames: nextCitraCustomGames
        }
      },
      saves: {
        ...(appSettings.saves || {}),
        ...(nextSettings.saves || {})
      },
      profile: {
        ...(appSettings.profile || {}),
        ...(nextSettings.profile || {}),
        displayName: nextProfileDisplayName
      },
      onboarding: {
        ...(appSettings.onboarding || {}),
        ...(nextSettings.onboarding || {})
      },
      darkMode: nextDarkMode,
      libraryPath: nextLibraryPath,
      emulatorPath: nextCitraActiveSavePath
    };

    await window.api.setSettings(appSettings);
    syncMainSettingsUI();
  }

  function getProfileDisplayName() {
    return appSettings?.profile?.displayName?.trim() || "Trainer";
  }

  function getCurrentCitraGameKey(settings = appSettings) {
    return settings?.emulators?.citra?.selectedGameKey || "oras";
  }

  function getCurrentCitraActivePath(settings = appSettings) {
    const selectedGameKey = getCurrentCitraGameKey(settings);
    return (
      settings?.emulators?.citra?.gameSaveLocations?.[selectedGameKey] ||
      settings?.emulators?.citra?.activeSavePath ||
      settings?.emulatorPath ||
      ""
    );
  }

  function getCitraGameProfiles(settings = appSettings) {
    const builtInGames = Object.entries(citraGameLabels).map(([id, name]) => ({
      id,
      name,
      activeSavePath: settings?.emulators?.citra?.gameSaveLocations?.[id] || "",
      isCustom: false
    }));

    const customGames = Array.isArray(settings?.emulators?.citra?.customGames)
      ? settings.emulators.citra.customGames.map(item => ({
        id: item.id,
        name: item.name,
        activeSavePath: item.activeSavePath || "",
        isCustom: true
      }))
      : [];

    return [...builtInGames, ...customGames];
  }

  function getSaveAssignedGameId(saveName, settings = appSettings) {
    const assignment = getSavePlatformAssignment(saveName, settings);
    return assignment?.platformKey === "citra" ? assignment.gameId : "";
  }

  function getSaveAssignedGameProfile(saveName, settings = appSettings) {
    const assignedId = getSaveAssignedGameId(saveName, settings);
    return getCitraGameProfiles(settings).find(game => game.id === assignedId) || null;
  }

  function renderSaveGameAssignments(selectedGameId = "", selectedSave = selectedSaveName) {
    if (!saveGameAssignmentSelect) return;

    const routeLabel = document.getElementById("saveGameAssignmentRoute");
    const games = getCitraGameProfiles();
    saveGameAssignmentSelect.innerHTML = '<option value="">Select game</option>';

    games.forEach(game => {
      const option = document.createElement("option");
      option.value = game.id;
      option.textContent = game.name;
      saveGameAssignmentSelect.appendChild(option);
    });

    saveGameAssignmentSelect.value = selectedGameId || "";
    saveGameAssignmentSelect.disabled = !selectedSave;

    // A newly selected save or game should always start with its long route
    // collapsed so the details panel stays compact.
    if (saveGameAssignmentRouteDetails) {
      saveGameAssignmentRouteDetails.open = false;
    }

    const selectedGame = games.find(game => game.id === (selectedGameId || ""));
    if (routeLabel) {
      routeLabel.textContent = selectedGame?.activeSavePath || "Not set";
    }
  }

  function renderCustomCitraGames() {
    const list = document.getElementById("customCitraGamesList");
    if (!list) return;

    const customGames = getCitraGameProfiles().filter(game => game.isCustom);
    list.innerHTML = "";

    if (customGames.length === 0) {
      list.innerHTML = `<p class="registered-emulator-empty">No custom games added yet.</p>`;
      return;
    }

    customGames.forEach(game => {
      const row = document.createElement("div");
      row.className = "registered-emulator-item";
      row.innerHTML = `
        <div class="registered-emulator-copy">
          <strong>${game.name}</strong>
          <span>${game.activeSavePath || "No path set"}</span>
        </div>
        <button class="delete-btn custom-citra-game-remove" data-game-id="${game.id}">Remove</button>
      `;

      list.appendChild(row);
    });

    list.querySelectorAll(".custom-citra-game-remove").forEach(button => {
      button.onclick = async () => {
        const gameId = button.dataset.gameId;
        const remainingGames = (appSettings?.emulators?.citra?.customGames || [])
          .filter(item => item.id !== gameId);
        const nextSaves = { ...(appSettings?.saves || {}) };

        Object.keys(nextSaves).forEach(saveName => {
          if (
            nextSaves[saveName]?.citraGameId === gameId ||
            (
              nextSaves[saveName]?.platformKey === "citra" &&
              nextSaves[saveName]?.gameId === gameId
            )
          ) {
            delete nextSaves[saveName].citraGameId;
            delete nextSaves[saveName].gameId;
            delete nextSaves[saveName].platformKey;
            if (Object.keys(nextSaves[saveName]).length === 0) {
              delete nextSaves[saveName];
            }
          }
        });

        await persistSettings({
          emulators: {
            citra: {
              customGames: remainingGames
            }
          },
          saves: nextSaves
        });
      };
    });
  }

  function getRegisteredEmulators(settings = appSettings) {
    return Array.isArray(settings?.launcherEmulators)
      ? settings.launcherEmulators
      : [];
  }

  function getHomeEmulatorOptions(settings = appSettings) {
    const registered = getRegisteredEmulators(settings);
    if (registered.length > 0) {
      return registered;
    }

    return Object.entries(settings?.emulators || {})
      .filter(([key]) => platformGameCatalog[key])
      .map(([key, emulator]) => ({
        id: key,
        name: emulator?.displayName || key,
        executablePath: emulator?.executablePath || "",
        platformKey: key
      }));
  }

  function getPlatformKeyForEmulator(emulator) {
    if (emulator?.platformKey) return emulator.platformKey;
    const name = (emulator?.name || "").toLowerCase();
    if (name.includes("melon")) return "melonds";
    if (name.includes("ryujinx")) return "ryujinx";
    if (name.includes("citra")) return "citra";
    return "citra";
  }

  function getSelectedHomeEmulator(settings = appSettings) {
    const emulators = getHomeEmulatorOptions(settings);
    const selectedId = getSelectedLauncherEmulatorId(settings);
    return emulators.find(item => item.id === selectedId) || emulators[0] || null;
  }

  function getPlatformGames(platformKey, settings = appSettings) {
    const baseGames = platformGameCatalog[platformKey] || [];

    if (platformKey !== "citra") {
      return baseGames;
    }

    const customGames = Array.isArray(settings?.emulators?.citra?.customGames)
      ? settings.emulators.citra.customGames.map(item => ({
        id: item.id,
        name: item.name,
        release: "Custom Citra game"
      }))
      : [];

    return [...baseGames, ...customGames];
  }

  function getSavePlatformAssignment(saveName, settings = appSettings) {
    const saveSettings = settings?.saves?.[saveName] || {};

    if (saveSettings.platformKey && saveSettings.gameId) {
      return {
        platformKey: saveSettings.platformKey,
        gameId: saveSettings.gameId
      };
    }

    if (saveSettings.citraGameId) {
      return {
        platformKey: "citra",
        gameId: saveSettings.citraGameId
      };
    }

    return null;
  }

  function getLinkedSavesForGame(platformKey, gameId) {
    return homeLibraryEntries.filter(entry => {
      const assignment = getSavePlatformAssignment(entry.name);
      return assignment?.platformKey === platformKey && assignment?.gameId === gameId;
    });
  }

  function closeNewSaveDialog() {
    if (newSaveDialog?.open) newSaveDialog.close();
    newSaveTarget = null;
    newSaveForm?.reset();
    if (newSaveStatus) {
      newSaveStatus.textContent = "";
      newSaveStatus.classList.remove("is-error");
    }
  }

  function openNewSaveDialog(emulator, platformKey, game) {
    const libraryPath =
      appSettings?.libraries?.primarySaveLibrary ?? appSettings.libraryPath ?? "";
    if (!libraryPath) {
      setMainPanel("settings");
      alert("Set your primary save library before adding a save.");
      return;
    }

    newSaveTarget = { emulator, platformKey, game, libraryPath };
    if (newSaveContext) {
      newSaveContext.textContent = `${emulator?.name || platformKey} · ${game.name}`;
    }
    if (newSaveNameInput) {
      newSaveNameInput.value = `${game.name.replace(/\s*\/\s*/g, " - ")} Run`;
    }
    if (newSaveSourceInput) newSaveSourceInput.value = "";
    if (newSaveStatus) newSaveStatus.textContent = "";
    newSaveDialog?.showModal();
    newSaveNameInput?.focus();
    newSaveNameInput?.select();
  }

  function renderSidebarEmulators() {
    const list = document.getElementById("sidebarEmulatorList");
    const empty = document.getElementById("sidebarEmulatorEmpty");
    if (!list) return;

    const emulators = getHomeEmulatorOptions();
    const selectedEmulator = getSelectedHomeEmulator();
    const isHomeActive = dashboardPanels.home?.classList.contains("active");
    list.innerHTML = "";

    if (empty) {
      empty.hidden = emulators.length > 0;
    }

    emulators.forEach(emulator => {
      const button = document.createElement("button");
      button.className = "sidebar-nav-button sidebar-emulator-button";
      button.classList.toggle("active", isHomeActive && emulator.id === selectedEmulator?.id);
      button.dataset.emulatorId = emulator.id;
      button.innerHTML = `
        <span>${escapeHtml(emulator.name)}</span>
        <small>${getPlatformGames(getPlatformKeyForEmulator(emulator)).length} games</small>
      `;

      button.onclick = async () => {
        await persistSettings({ selectedLauncherEmulatorId: emulator.id });
        setMainPanel("home");
      };

      list.appendChild(button);
    });
  }

  function renderHomeGameLibrary() {
    const selectedEmulator = getSelectedHomeEmulator();
    const platformKey = getPlatformKeyForEmulator(selectedEmulator);
    const platformGames = getPlatformGames(platformKey);
    const grid = document.getElementById("homeGameGrid");
    const kicker = document.getElementById("homePlatformKicker");
    const title = document.getElementById("homePlatformTitle");
    const subtitle = document.getElementById("homePlatformSubtitle");
    const summary = document.getElementById("homeSaveSummary");

    if (!grid) return;

    const emulatorName = selectedEmulator?.name || "Citra";
    const linkedSaveCount = homeLibraryEntries.filter(entry => {
      const assignment = getSavePlatformAssignment(entry.name);
      return assignment?.platformKey === platformKey;
    }).length;

    if (kicker) kicker.textContent = emulatorName;
    if (title) title.textContent = `${emulatorName} Pokemon games`;
    if (subtitle) {
      subtitle.textContent =
        "Each card shows the saves linked to that game. Active save paths and executable setup stay in Settings.";
    }

    if (summary) {
      const libraryPath =
        appSettings?.libraries?.primarySaveLibrary ?? appSettings.libraryPath ?? "";
      if (!libraryPath) {
        summary.textContent = "Set a primary save library in Settings to show linked saves here.";
      } else if (homeLibraryEntries.length === 0) {
        summary.textContent = "No saves were found in the primary save library.";
      } else {
        summary.textContent =
          `${linkedSaveCount} of ${homeLibraryEntries.length} saves linked to ${emulatorName} games.`;
      }
    }

    grid.innerHTML = "";

    platformGames.forEach(game => {
      const linkedSaves = getLinkedSavesForGame(platformKey, game.id);
      const card = document.createElement("article");
      card.className = "home-game-card";
      card.innerHTML = `
        <div class="home-game-card-header">
          <div>
            <span>${escapeHtml(game.release)}</span>
            <h3>${escapeHtml(game.name)}</h3>
          </div>
          <strong>${linkedSaves.length}</strong>
        </div>
        <div class="home-linked-save-list">
          ${linkedSaves.length > 0
            ? linkedSaves.map(save => `
              <button class="home-linked-save" data-save-name="${escapeHtml(save.name)}">
                <img src="${getPokemonSpriteUrl(spriteMap[save.name] || 25)}" alt="" />
                <span>${escapeHtml(save.name)}</span>
              </button>
            `).join("")
            : `<p>No saves linked yet.</p>`}
        </div>
        <div class="home-game-card-actions">
          <button type="button" class="home-add-save secondary">Add Save</button>
        </div>
      `;

      card.querySelectorAll(".home-linked-save").forEach(button => {
        button.onclick = () => openSaveLibraryFromDashboard(button.dataset.saveName);
      });
      card.querySelector(".home-add-save").onclick = () => {
        openNewSaveDialog(selectedEmulator, platformKey, game);
      };

      grid.appendChild(card);
    });
  }

  document.getElementById("browseNewSaveSource")?.addEventListener("click", async () => {
    const sourcePath = await window.api.selectSaveFile();
    if (sourcePath && newSaveSourceInput) newSaveSourceInput.value = sourcePath;
  });

  document.getElementById("closeNewSaveDialog")?.addEventListener("click", closeNewSaveDialog);
  document.getElementById("cancelNewSave")?.addEventListener("click", closeNewSaveDialog);

  newSaveForm?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!newSaveTarget) return;

    const saveName = newSaveNameInput?.value?.trim() || "";
    const sourcePath = newSaveSourceInput?.value?.trim() || "";
    if (!saveName || !sourcePath) {
      if (newSaveStatus) {
        newSaveStatus.textContent = "Enter a save name and choose a source file.";
        newSaveStatus.classList.add("is-error");
      }
      return;
    }

    const submitButton = document.getElementById("createNewSave");
    if (submitButton) submitButton.disabled = true;
    if (newSaveStatus) {
      newSaveStatus.textContent = "Adding save…";
      newSaveStatus.classList.remove("is-error");
    }

    const result = await window.api.importSave(
      sourcePath,
      newSaveTarget.libraryPath,
      saveName
    );

    if (!result.success) {
      if (newSaveStatus) {
        newSaveStatus.textContent = result.error || "Unable to add the save.";
        newSaveStatus.classList.add("is-error");
      }
      if (submitButton) submitButton.disabled = false;
      return;
    }

    const assignment = {
      platformKey: newSaveTarget.platformKey,
      gameId: newSaveTarget.game.id
    };
    if (newSaveTarget.platformKey === "citra") {
      assignment.citraGameId = newSaveTarget.game.id;
    }

    await persistSettings({
      saves: {
        ...(appSettings?.saves || {}),
        [result.entry.name]: assignment
      }
    });
    await syncHomeSaveLibrary();
    if (submitButton) submitButton.disabled = false;
    closeNewSaveDialog();
  });

  async function syncHomeSaveLibrary() {
    const libraryPath =
      appSettings?.libraries?.primarySaveLibrary ?? appSettings.libraryPath ?? "";

    if (!libraryPath) {
      homeLibraryEntries = [];
      renderHomeGameLibrary();
      return;
    }

    const result = await window.api.readDirectory(libraryPath);
    homeLibraryEntries = result.success
      ? result.entries.filter(entry => !entry.isDirectory)
      : [];

    renderHomeGameLibrary();
  }

  function getSelectedLauncherEmulatorId(settings = appSettings) {
    return (
      settings?.selectedLauncherEmulatorId ||
      getRegisteredEmulators(settings)[0]?.id ||
      ""
    );
  }

  function renderRegisteredEmulators() {
    const list = document.getElementById("registeredEmulatorList");
    if (!list) return;

    const emulators = getRegisteredEmulators();
    list.innerHTML = "";

    if (emulators.length === 0) {
      list.innerHTML = `<p class="registered-emulator-empty">No emulators added yet.</p>`;
      return;
    }

    emulators.forEach(emulator => {
      const row = document.createElement("div");
      row.className = "registered-emulator-item";
      row.innerHTML = `
        <div class="registered-emulator-copy">
          <strong>${emulator.name}</strong>
          <span>${emulator.executablePath || "No path set"}</span>
        </div>
        <button class="delete-btn registered-emulator-remove" data-emulator-id="${emulator.id}">Remove</button>
      `;

      list.appendChild(row);
    });

    list.querySelectorAll(".registered-emulator-remove").forEach(button => {
      button.onclick = async () => {
        const emulatorId = button.dataset.emulatorId;
        const remaining = getRegisteredEmulators().filter(item => item.id !== emulatorId);
        const nextSelectedId =
          getSelectedLauncherEmulatorId() === emulatorId
            ? (remaining[0]?.id || "")
            : getSelectedLauncherEmulatorId();

        await persistSettings({
          launcherEmulators: remaining,
          selectedLauncherEmulatorId: nextSelectedId
        });
      };
    });
  }

  function syncActiveEmulatorPicker() {
    if (!activeEmulatorSelect) return;

    const emulators = getRegisteredEmulators();
    const selectedId = getSelectedLauncherEmulatorId();
    activeEmulatorSelect.innerHTML = '<option value="">Select emulator</option>';

    emulators.forEach(emulator => {
      const option = document.createElement("option");
      option.value = emulator.id;
      option.textContent = emulator.name;
      activeEmulatorSelect.appendChild(option);
    });

    const manageOption = document.createElement("option");
    manageOption.value = "__manage__";
    manageOption.textContent = "Set up or manage emulators…";
    activeEmulatorSelect.appendChild(manageOption);

    activeEmulatorSelect.value = selectedId && emulators.some(item => item.id === selectedId)
      ? selectedId
      : "";

    if (startEmulatorButton) {
      startEmulatorButton.disabled = !activeEmulatorSelect.value;
    }
  }

  function syncSettingsChecklist() {
    const libraryReady = Boolean(
      appSettings?.libraries?.primarySaveLibrary || appSettings.libraryPath
    );
    const routeReady = getCitraGameProfiles(appSettings)
      .some(game => Boolean(game.activeSavePath));
    const emulatorReady = getRegisteredEmulators(appSettings)
      .some(emulator => Boolean(emulator.executablePath));
    const checklist = [
      ["setupLibraryCheck", libraryReady],
      ["setupRouteCheck", routeReady],
      ["setupEmulatorCheck", emulatorReady]
    ];

    checklist.forEach(([id, complete]) => {
      document.getElementById(id)?.classList.toggle("is-complete", complete);
    });

    const completeCount = checklist.filter(([, complete]) => complete).length;
    const badge = document.getElementById("settingsCompletionBadge");
    if (badge) badge.textContent = `${completeCount} of 3 ready`;
  }

  async function loadSaveLibraryEntries(libraryPath) {
    showScreen("screen-select");

    const result = await window.api.readDirectory(libraryPath);
    const container = document.getElementById("saveGrid");

    if (!result.success) {
      container.innerHTML = `<p style="color:red;">${result.error}</p>`;
      return;
    }

    if (result.entries.length === 0) {
      container.innerHTML = `<p>No files found in this directory.</p>`;
      return;
    }

    currentEntries = result.entries.filter(entry => !entry.isDirectory);
    renderSaveCards(currentEntries);
  }

  function syncMainSettingsUI() {
    const libraryPath =
      appSettings?.libraries?.primarySaveLibrary ?? appSettings.libraryPath ?? "";
    const citraExe =
      appSettings?.emulators?.citra?.executablePath ?? "";
    const citraGameKey = getCurrentCitraGameKey(appSettings);
    const citraRoutes = {
      oras: appSettings?.emulators?.citra?.gameSaveLocations?.oras ?? "",
      x_y: appSettings?.emulators?.citra?.gameSaveLocations?.x_y ?? "",
      sun_moon: appSettings?.emulators?.citra?.gameSaveLocations?.sun_moon ?? "",
      ultra_sun_moon: appSettings?.emulators?.citra?.gameSaveLocations?.ultra_sun_moon ?? ""
    };
    const displayName = getProfileDisplayName();

    if (mainLibraryInput) mainLibraryInput.value = libraryPath;
    if (citraExecutableInput) citraExecutableInput.value = citraExe;
    if (profileNameInput) profileNameInput.value = displayName === "Trainer" ? "" : displayName;
    if (citraOrasSaveInput) citraOrasSaveInput.value = citraRoutes.oras;
    if (citraXySaveInput) citraXySaveInput.value = citraRoutes.x_y;
    if (citraSunMoonSaveInput) citraSunMoonSaveInput.value = citraRoutes.sun_moon;
    if (citraUsumSaveInput) citraUsumSaveInput.value = citraRoutes.ultra_sun_moon;
    if (customCitraGameNameInput) customCitraGameNameInput.value = "";
    if (customCitraGamePathInput) customCitraGamePathInput.value = "";
    if (emulatorNameInput) emulatorNameInput.value = "";
    if (emulatorExecutableInput) emulatorExecutableInput.value = "";

    const dashboardGreeting = document.getElementById("dashboardGreeting");
    const sidebarProfileName = document.getElementById("sidebarProfileName");
    const openLibraryBtn = document.getElementById("dashboardOpenLibrary");

    if (dashboardGreeting) {
      dashboardGreeting.textContent = `Welcome back, ${displayName}.`;
    }

    if (sidebarProfileName) sidebarProfileName.textContent = displayName;
    if (openLibraryBtn) openLibraryBtn.disabled = !libraryPath;
    renderSidebarEmulators();
    renderRegisteredEmulators();
    renderCustomCitraGames();
    syncActiveEmulatorPicker();
    renderHomeGameLibrary();
    syncHomeSaveLibrary();
    renderSaveGameAssignments(getSaveAssignedGameId(selectedSaveName || ""));
    syncSettingsChecklist();
  }

  function setMainPanel(panelKey) {
    Object.entries(dashboardPanels).forEach(([key, panel]) => {
      if (panel) {
        panel.classList.toggle("active", key === panelKey);
      }
    });

    Object.entries(dashboardNavButtons).forEach(([key, button]) => {
      if (button) {
        button.classList.toggle("active", key === panelKey);
      }
    });

    document.querySelectorAll(".sidebar-emulator-button").forEach(button => {
      button.classList.toggle(
        "active",
        panelKey === "home" &&
          button.dataset.emulatorId === getSelectedHomeEmulator()?.id
      );
    });

    document.querySelector(".app-main-topbar")
      ?.classList.toggle("is-settings-hidden", panelKey === "settings");
  }

  function openSettings({ returnScreen = null, focusId = "" } = {}) {
    settingsReturnScreen = returnScreen;
    syncMainSettingsUI();
    setMainPanel("settings");
    showScreen("screen-main");

    if (focusId) {
      requestAnimationFrame(() => {
        document.getElementById(focusId)?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }

  function closeSettings() {
    if (settingsReturnScreen) {
      const returnScreen = settingsReturnScreen;
      settingsReturnScreen = null;
      showScreen(returnScreen);
      return;
    }

    setMainPanel("home");
  }

  function showSetupGuide() {
    if (setupGuideDialog && !setupGuideDialog.open) {
      setupGuideDialog.showModal();
    }
  }

  async function closeSetupGuide(openSetup = false) {
    if (setupGuideDialog?.open) setupGuideDialog.close();
    await persistSettings({
      onboarding: {
        ...(appSettings.onboarding || {}),
        hasSeenGuide: true
      }
    });

    if (openSetup) openSettings();
  }

  async function openSaveLibraryFromDashboard(saveNameToSelect = "") {
    const libraryPath =
      appSettings?.libraries?.primarySaveLibrary ?? appSettings.libraryPath ?? "";

    if (!libraryPath) {
      setMainPanel("settings");
      alert("Set your primary save library first.");
      return;
    }

    selectedLibraryPath = libraryPath;
    libraryInput.value = libraryPath;
    emulatorInput.value = selectedEmulatorPath || "";
    validateLibraryInput();
    validateEmulatorInput();
    await loadSaveLibraryEntries(selectedLibraryPath);

    if (saveNameToSelect) {
      const targetCard = Array.from(document.querySelectorAll(".save-card"))
        .find(card => card.dataset.saveName === saveNameToSelect);
      if (targetCard) targetCard.click();
    }
  }

  function validateLibraryInput() {
    const value = libraryInput.value.trim();
    libraryNext.disabled = value.length === 0;
  }

  function validateEmulatorInput() {
    const value = emulatorInput.value.trim();
    emulatorNext.disabled = value.length === 0;
  }

  function renderSaveCards(entries) {
    const container = document.getElementById("saveGrid");
    container.innerHTML = "";
    document.getElementById("selectNext").disabled = true;
    selectedSavePath = null;
    selectedSaveName = null;
    renderSaveGameAssignments("", null);

    entries.forEach(entry => {
      let pokemonId = spriteMap[entry.name];

      if (!pokemonId) {
        pokemonId = Math.floor(Math.random() * 807) + 1;
        spriteMap[entry.name] = pokemonId;
        window.api.setSaveSprite(entry.name, pokemonId);
      }

      const card = document.createElement("div");
      card.classList.add("save-card");
      card.dataset.saveName = entry.name;

      card.innerHTML = `
        <img class="save-sprite" src="${getPokemonSpriteUrl(pokemonId)}">
        <h3>${entry.name}</h3>
      `;

      card.onclick = () => {
        document.querySelectorAll(".save-card").forEach(c =>
          c.classList.remove("selected")
        );

        card.classList.add("selected");
        selectedSavePath = entry.fullPath;
        selectedSaveName = entry.name;
        // Update Save Details panel
        const nameEl = document.getElementById("detailSaveName");
        const modifiedEl = document.getElementById("detailLastModified");
        const sizeEl = document.getElementById("detailSize");

        if (nameEl) nameEl.textContent = entry.name;

        if (modifiedEl && entry.mtime) {
          const modifiedDate = new Date(entry.mtime);
          modifiedEl.textContent = modifiedDate.toLocaleString();
        }

        if (sizeEl && typeof entry.size === "number") {
          const sizeKB = (entry.size / 1024).toFixed(2);
          sizeEl.textContent = `${sizeKB} KB`;
        }
        document.getElementById("selectNext").disabled = false;
        renderSaveGameAssignments(getSaveAssignedGameId(entry.name), entry.name);

        const pokemonId = spriteMap[entry.name];
        if (pokemonId) {
          selectedPokemonId = pokemonId;
          document.getElementById("editSpritePreview").src = getPokemonSpriteUrl(pokemonId);

          const pokemon = pokemonList.find(p => p.id === pokemonId);
          if (pokemon) {
            document.getElementById("spriteSearchInput").value = pokemon.name;
          }
        }
      };

      container.appendChild(card);
    });
  }

  libraryInput.addEventListener("input", validateLibraryInput);
  emulatorInput.addEventListener("input", validateEmulatorInput);

  function showScreen(id) {
    document.querySelectorAll(".screen").forEach(screen =>
      screen.classList.remove("active")
    );
    const nextScreen = document.getElementById(id);
    nextScreen.classList.add("active");
    nextScreen.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }

  document.getElementById("welcomeNext").onclick = () => {
    syncMainSettingsUI();
    setMainPanel("settings");
    showScreen("screen-main");
    showSetupGuide();
  };

  if (dashboardNavButtons.home) {
    dashboardNavButtons.home.onclick = () => setMainPanel("home");
  }

  if (dashboardNavButtons.settings) {
    dashboardNavButtons.settings.onclick = () => openSettings();
  }

  const dashboardGoSettings = document.getElementById("dashboardGoSettings");
  if (dashboardGoSettings) {
    dashboardGoSettings.onclick = () => openSettings();
  }

  document.getElementById("settingsBack")?.addEventListener("click", closeSettings);
  document.getElementById("settingsOpenGuide")?.addEventListener("click", showSetupGuide);
  document.getElementById("closeSetupGuide")?.addEventListener("click", () => closeSetupGuide(false));
  document.getElementById("setupGuideLater")?.addEventListener("click", () => closeSetupGuide(false));
  document.getElementById("setupGuideStart")?.addEventListener("click", () => closeSetupGuide(true));
  setupGuideDialog?.addEventListener("cancel", event => {
    event.preventDefault();
    closeSetupGuide(false);
  });

  const dashboardOpenLibrary = document.getElementById("dashboardOpenLibrary");
  if (dashboardOpenLibrary) {
    dashboardOpenLibrary.onclick = () => {
      openSaveLibraryFromDashboard();
    };
  }

  const browseMainLibrary = document.getElementById("browseMainLibrary");
  if (browseMainLibrary) {
    browseMainLibrary.onclick = async () => {
      const folder = await window.api.selectFolder();
      if (!folder) return;
      if (mainLibraryInput) mainLibraryInput.value = folder;
    };
  }

  const browseEmulatorExecutable = document.getElementById("browseEmulatorExecutable");
  if (browseEmulatorExecutable) {
    browseEmulatorExecutable.onclick = async () => {
      const selectedPath = await window.api.selectEmulatorExecutable();
      if (!selectedPath) return;
      if (emulatorExecutableInput) emulatorExecutableInput.value = selectedPath;
    };
  }

  const browseCustomCitraGamePath = document.getElementById("browseCustomCitraGamePath");
  if (browseCustomCitraGamePath) {
    browseCustomCitraGamePath.onclick = async () => {
      const folder = await window.api.selectFolder();
      if (!folder) return;
      if (customCitraGamePathInput) customCitraGamePathInput.value = folder;
    };
  }

  const citraRouteBrowsers = [
    { buttonId: "browseCitraOrasSave", input: citraOrasSaveInput },
    { buttonId: "browseCitraXySave", input: citraXySaveInput },
    { buttonId: "browseCitraSunMoonSave", input: citraSunMoonSaveInput },
    { buttonId: "browseCitraUsumSave", input: citraUsumSaveInput }
  ];

  citraRouteBrowsers.forEach(({ buttonId, input }) => {
    const button = document.getElementById(buttonId);
    if (!button) return;

    button.onclick = async () => {
      const folder = await window.api.selectFolder();
      if (!folder) return;
      if (input) input.value = folder;
    };
  });

  const saveMainSettings = document.getElementById("saveMainSettings");
  if (saveMainSettings) {
    saveMainSettings.onclick = async () => {
      const nextLibraryPath = mainLibraryInput?.value?.trim() || "";
      const nextCitraGameKey = getCurrentCitraGameKey(appSettings);
      const nextCitraRoutes = {
        oras: citraOrasSaveInput?.value?.trim() || "",
        x_y: citraXySaveInput?.value?.trim() || "",
        sun_moon: citraSunMoonSaveInput?.value?.trim() || "",
        ultra_sun_moon: citraUsumSaveInput?.value?.trim() || ""
      };
      const nextCitraPath = nextCitraRoutes[nextCitraGameKey] || "";
      const nextCitraExe =
        citraExecutableInput?.value?.trim() ||
        appSettings?.emulators?.citra?.executablePath ||
        "";
      const nextProfileName = profileNameInput?.value?.trim() || "";

      await persistSettings({
        profile: {
          displayName: nextProfileName
        },
        libraries: {
          primarySaveLibrary: nextLibraryPath
        },
        emulators: {
          citra: {
            selectedGameKey: nextCitraGameKey,
            activeSavePath: nextCitraPath,
            executablePath: nextCitraExe,
            gameSaveLocations: nextCitraRoutes
          }
        },
        libraryPath: nextLibraryPath,
        emulatorPath: nextCitraPath
      });

      selectedLibraryPath = nextLibraryPath;
      selectedEmulatorPath = nextCitraPath;
      if (libraryInput) libraryInput.value = nextLibraryPath;
      if (emulatorInput) emulatorInput.value = nextCitraPath;
      validateLibraryInput();
      validateEmulatorInput();
      if (settingsSaveStatus) {
        settingsSaveStatus.textContent = "Settings saved. You can continue filling the checklist or go back when ready.";
      }
    };
  }

  const addCustomCitraGameButton = document.getElementById("addCustomCitraGameButton");
  if (addCustomCitraGameButton) {
    addCustomCitraGameButton.onclick = async () => {
      const name = customCitraGameNameInput?.value?.trim() || "";
      const activeSavePath = customCitraGamePathInput?.value?.trim() || "";

      if (!name || !activeSavePath) {
        alert("Add both a custom game name and active save route.");
        return;
      }

      const duplicate = getCitraGameProfiles().some(game =>
        game.name.toLowerCase() === name.toLowerCase()
      );

      if (duplicate) {
        alert("That game already exists.");
        return;
      }

      await persistSettings({
        emulators: {
          citra: {
            customGames: [
              ...(appSettings?.emulators?.citra?.customGames || []),
              {
                id: `custom-citra-game-${Date.now()}`,
                name,
                activeSavePath
              }
            ]
          }
        }
      });
    };
  }

  const addEmulatorButton = document.getElementById("addEmulatorButton");
  if (addEmulatorButton) {
    addEmulatorButton.onclick = async () => {
      const name = emulatorNameInput?.value?.trim() || "";
      const executablePath = emulatorExecutableInput?.value?.trim() || "";

      if (!name || !executablePath) {
        alert("Add both an emulator name and executable path.");
        return;
      }

      const currentEmulators = getRegisteredEmulators();
      const duplicate = currentEmulators.some(item =>
        item.name.toLowerCase() === name.toLowerCase() ||
        item.executablePath === executablePath
      );

      if (duplicate) {
        alert("That emulator is already registered.");
        return;
      }

      const newEmulator = {
        id: `emulator-${Date.now()}`,
        name,
        executablePath
      };

      await persistSettings({
        launcherEmulators: [...currentEmulators, newEmulator],
        selectedLauncherEmulatorId:
          getSelectedLauncherEmulatorId() || newEmulator.id
      });
    };
  }

  if (activeEmulatorSelect) {
    activeEmulatorSelect.onchange = async () => {
      const selectedLauncherEmulatorId = activeEmulatorSelect.value || "";

      if (selectedLauncherEmulatorId === "__manage__") {
        syncActiveEmulatorPicker();
        openSettings({ returnScreen: "screen-active", focusId: "settingsEmulatorsCard" });
        return;
      }

      if (startEmulatorButton) {
        startEmulatorButton.disabled = !selectedLauncherEmulatorId;
      }

      await persistSettings({ selectedLauncherEmulatorId });
    };
  }

  if (saveGameAssignmentSelect) {
    saveGameAssignmentSelect.onchange = async () => {
      if (!selectedSaveName) return;

      const citraGameId = saveGameAssignmentSelect.value || "";
      const nextSaves = { ...(appSettings?.saves || {}) };

      nextSaves[selectedSaveName] = {
        ...(nextSaves[selectedSaveName] || {}),
        platformKey: "citra",
        gameId: citraGameId,
        citraGameId
      };

      if (!citraGameId) {
        delete nextSaves[selectedSaveName].platformKey;
        delete nextSaves[selectedSaveName].gameId;
        delete nextSaves[selectedSaveName].citraGameId;
        if (Object.keys(nextSaves[selectedSaveName]).length === 0) {
          delete nextSaves[selectedSaveName];
        }
      }

      await persistSettings({ saves: nextSaves });
      renderSaveGameAssignments(citraGameId, selectedSaveName);
    };
  }

  document.getElementById("libraryBack").onclick = () =>
    showScreen("screen-main");

  document.getElementById("libraryNext").onclick = () =>
    showScreen("screen-emulator");

  document.getElementById("emulatorBack").onclick = () =>
    showScreen("screen-library");

  document.getElementById("emulatorNext").onclick = async () => {
    selectedLibraryPath = libraryInput.value
      .trim()
      .replace(/^['\"]|['\"]$/g, "");

    selectedEmulatorPath = emulatorInput.value
      .trim()
      .replace(/^['\"]|['\"]$/g, "");

    const currentGameKey = getCurrentCitraGameKey(appSettings);

    await persistSettings({
      libraries: {
        primarySaveLibrary: selectedLibraryPath
      },
      emulators: {
        citra: {
          activeSavePath: selectedEmulatorPath,
          gameSaveLocations: {
            [currentGameKey]: selectedEmulatorPath
          }
        }
      },
      libraryPath: selectedLibraryPath,
      emulatorPath: selectedEmulatorPath
    });

    await loadSaveLibraryEntries(selectedLibraryPath);
  };

  document.getElementById("selectBack").onclick = () =>
    showScreen("screen-main");

  darkModeToggles.forEach(toggle => {
    toggle.addEventListener("change", async () => {
      const isDarkMode = toggle.checked;
      applyTheme(isDarkMode);
      await persistSettings({ darkMode: isDarkMode });
    });
  });

  function populateActiveDetails() {
    if (!selectedSaveName) return;

    const entry = currentEntries.find(e => e.name === selectedSaveName);
    if (!entry) return;

    const nameEl = document.getElementById("activeSaveName");
    const modifiedEl = document.getElementById("activeLastModified");
    const sizeEl = document.getElementById("activeSize");
    const spriteEl = document.getElementById("activeSaveSprite");
    const activeSaveTitle = document.getElementById("activeSaveTitle");
    const assignedGame = getSaveAssignedGameProfile(selectedSaveName);

    if (nameEl) nameEl.textContent = selectedSaveName;
    if (activeSaveTitle) {
      activeSaveTitle.textContent = assignedGame
        ? `${assignedGame.name} is active`
        : "Active Save";
    }

    if (modifiedEl && entry.mtime) {
      const modifiedDate = new Date(entry.mtime);
      modifiedEl.textContent = modifiedDate.toLocaleString();
    }

    if (sizeEl && typeof entry.size === "number") {
      const sizeKB = (entry.size / 1024).toFixed(2);
      sizeEl.textContent = `${sizeKB} KB`;
    }

    const pokemonId = spriteMap[selectedSaveName];
    if (spriteEl && pokemonId) {
      spriteEl.src = getPokemonSpriteUrl(pokemonId);
    }

  }

  document.getElementById("selectNext").onclick = async () => {
    if (!selectedSavePath) return;

    const assignedGame = getSaveAssignedGameProfile(selectedSaveName);

    if (!assignedGame) {
      alert("Set which game this save belongs to before loading it.");
      return;
    }

    if (!assignedGame.activeSavePath) {
      alert(`Set an active save route for ${assignedGame.name} in Settings first.`);
      return;
    }

    selectedEmulatorPath = assignedGame.activeSavePath;
    if (emulatorInput) emulatorInput.value = assignedGame.activeSavePath;

    const result = await window.api.activateSave(
      selectedSavePath,
      selectedEmulatorPath
    );

    if (!result.success) {
      alert(result.error);
      return;
    }

    showScreen("screen-active");
    populateActiveDetails();
  };

  document.getElementById("activeBack").onclick = async () => {

    const autosaveToggle = document.getElementById("autosaveToggle");
    const autosaveEnabled = autosaveToggle && autosaveToggle.checked;

    if (autosaveEnabled && selectedSaveName) {
      const result = await window.api.saveGame(
        selectedEmulatorPath,
        selectedLibraryPath,
        selectedSaveName
      );

      if (!result.success) {
        alert(result.error);
        return;
      }
    }

    showScreen("screen-select");
  };

  document.getElementById("saveGameButton").onclick = async () => {
    if (!selectedSaveName) {
      alert("No save selected.");
      return;
    }

    const result = await window.api.saveGame(
      selectedEmulatorPath,
      selectedLibraryPath,
      selectedSaveName
    );

    if (!result.success) {
      alert(result.error);
      return;
    }

    alert("Game saved successfully!");
    const refresh = await window.api.readDirectory(selectedLibraryPath);
    if (refresh.success) {
      currentEntries = refresh.entries.filter(e => !e.isDirectory);
      populateActiveDetails();
    }
  };

  if (startEmulatorButton) {
    startEmulatorButton.onclick = async () => {
      const emulatorId = activeEmulatorSelect?.value || "";
      const emulator = getRegisteredEmulators().find(item => item.id === emulatorId);

      if (!emulator?.executablePath) {
        alert("Select an emulator with a valid executable path first.");
        return;
      }

      const result = await window.api.launchEmulator(emulator.executablePath);

      if (!result.success) {
        alert(result.error);
      }
    };
  }

  const duplicateBtn = document.getElementById("duplicateSaveButton");
  if (duplicateBtn) {
    duplicateBtn.onclick = async () => {
      if (!selectedSavePath || !selectedSaveName) {
        alert("No save selected.");
        return;
      }

      const result = await window.api.duplicateSave(
        selectedLibraryPath,
        selectedSaveName,
        null
      );

      if (!result.success) {
        alert(result.error);
        return;
      }

      const refresh = await window.api.readDirectory(selectedLibraryPath);
      if (refresh.success) {
        currentEntries = refresh.entries.filter(e => !e.isDirectory);
        renderSaveCards(currentEntries);
        renderSaveGameAssignments("", null);
      }
    };
  }

  const deleteBtn = document.getElementById("deleteSaveButton");
  if (deleteBtn) {
    deleteBtn.onclick = async () => {
      if (!selectedSaveName) {
        alert("No save selected.");
        return;
      }

      const confirmDelete = confirm(
        `Are you sure you want to delete "${selectedSaveName}"?`
      );

      if (!confirmDelete) return;

      const result = await window.api.deleteSave(
        selectedLibraryPath,
        selectedSaveName
      );

      if (!result.success) {
        alert(result.error);
        return;
      }

      const nextSaves = { ...(appSettings?.saves || {}) };
      delete nextSaves[selectedSaveName];
      await persistSettings({ saves: nextSaves });

      const refresh = await window.api.readDirectory(selectedLibraryPath);
      if (refresh.success) {
        currentEntries = refresh.entries.filter(e => !e.isDirectory);
        renderSaveCards(currentEntries);
        renderSaveGameAssignments("", null);
      }
    };
  }

  /* Rename Save */
  const renameBtn = document.getElementById("renameSaveButton");

  function showRenameModal(currentName) {
    return new Promise((resolve) => {
      const overlay = document.createElement("div");
      overlay.style.position = "fixed";
      overlay.style.inset = "0";
      overlay.style.background = "rgba(0,0,0,0.4)";
      overlay.style.display = "flex";
      overlay.style.alignItems = "center";
      overlay.style.justifyContent = "center";
      overlay.style.zIndex = "9999";

      const modal = document.createElement("div");
      modal.style.background = "white";
      modal.style.padding = "20px";
      modal.style.borderRadius = "12px";
      modal.style.width = "300px";
      modal.style.display = "flex";
      modal.style.flexDirection = "column";
      modal.style.gap = "10px";

      const input = document.createElement("input");
      input.type = "text";
      input.value = currentName;
      input.style.padding = "8px";
      input.style.borderRadius = "6px";
      input.style.border = "1px solid #ccc";

      const buttons = document.createElement("div");
      buttons.style.display = "flex";
      buttons.style.justifyContent = "flex-end";
      buttons.style.gap = "8px";

      const cancelBtn = document.createElement("button");
      cancelBtn.textContent = "Cancel";

      const confirmBtn = document.createElement("button");
      confirmBtn.textContent = "Rename";

      buttons.appendChild(cancelBtn);
      buttons.appendChild(confirmBtn);

      modal.appendChild(input);
      modal.appendChild(buttons);
      overlay.appendChild(modal);
      document.body.appendChild(overlay);

      cancelBtn.onclick = () => {
        document.body.removeChild(overlay);
        resolve(null);
      };

      confirmBtn.onclick = () => {
        const value = input.value.trim();
        document.body.removeChild(overlay);
        resolve(value || null);
      };
    });
  }

  if (renameBtn) {
    renameBtn.onclick = async () => {
      if (!selectedSaveName) {
        alert("No save selected.");
        return;
      }

      const newName = await showRenameModal(selectedSaveName);
      if (!newName || newName === selectedSaveName) return;

      const result = await window.api.renameSave(
        selectedLibraryPath,
        selectedSaveName,
        newName
      );

      if (!result.success) {
        alert(result.error);
        return;
      }

      const nextSaveName = result.newName || newName;
      const nextSaves = { ...(appSettings?.saves || {}) };
      if (nextSaves[selectedSaveName]) {
        nextSaves[nextSaveName] = nextSaves[selectedSaveName];
        delete nextSaves[selectedSaveName];
        await persistSettings({ saves: nextSaves });
      }

      const refresh = await window.api.readDirectory(selectedLibraryPath);
      if (refresh.success) {
        currentEntries = refresh.entries.filter(e => !e.isDirectory);
        renderSaveCards(currentEntries);
        renderSaveGameAssignments("", null);
      }
    };
  }

  /* Folder selection */
  document.getElementById("browseLibrary").onclick = async () => {
    const folder = await window.api.selectFolder();
    if (folder) {
      libraryInput.value = folder.replace(/^['\"]|['\"]$/g, "");
      document.getElementById("libraryStatus").textContent = folder;
      validateLibraryInput();
      selectedLibraryPath = folder;
    }
  };

  document.getElementById("browseEmulator").onclick = async () => {
    const folder = await window.api.selectFolder();
    if (folder) {
      emulatorInput.value = folder.replace(/^['\"]|['\"]$/g, "");
      document.getElementById("emulatorStatus").textContent = folder;
      validateEmulatorInput();
      selectedEmulatorPath = folder;
    }
  };


  /* =========================
     Pokémon Search System
     ========================= */

  const spriteSearchInput = document.getElementById("spriteSearchInput");
  const spritePreview = document.getElementById("editSpritePreview");
  const applySpriteButton = document.getElementById("applySpriteButton");

  // Create dropdown container
  const dropdown = document.createElement("div");
  dropdown.classList.add("pokemon-dropdown");
  spriteSearchInput.parentNode.appendChild(dropdown);

  spriteSearchInput.addEventListener("input", () => {
    const query = spriteSearchInput.value.toLowerCase();
    dropdown.innerHTML = "";

    if (!query) return;

    filteredPokemon = pokemonList
      .filter(p => p.name.toLowerCase().includes(query))
      .slice(0, 20);

    filteredPokemon.forEach(p => {
      const item = document.createElement("div");
      item.classList.add("pokemon-item");
      item.textContent = `${p.id}. ${p.name}`;

      item.onclick = () => {
        selectedPokemonId = p.id;
        spriteSearchInput.value = p.name;
        dropdown.innerHTML = "";

        spritePreview.src = getPokemonSpriteUrl(p.id);
      };

      dropdown.appendChild(item);
    });
  });

  applySpriteButton.onclick = () => {
    if (!selectedPokemonId) return;

    const selectedCard = document.querySelector(".save-card.selected");
    if (!selectedCard) return;

    let img = selectedCard.querySelector("img");

    if (!img) {
      img = document.createElement("img");
      selectedCard.appendChild(img);
    }

    img.src = getPokemonSpriteUrl(selectedPokemonId);

    if (selectedSaveName) {
      window.api.setSaveSprite(selectedSaveName, selectedPokemonId);
      spriteMap[selectedSaveName] = selectedPokemonId;
    }
  };

  // =============================
// Add Pair Pokémon Search Logic
// =============================

const player1Search = document.getElementById("player1SearchInput");
const player2Search = document.getElementById("player2SearchInput");
const player1Preview = document.getElementById("player1SpritePreview");
const player2Preview = document.getElementById("player2SpritePreview");
const player1TypesPreview = document.getElementById("player1TypesPreview");
const player2TypesPreview = document.getElementById("player2TypesPreview");
const nuzlockeSearchInput = document.getElementById("nuzlockeSearchInput");
const nuzlockeSpritePreview = document.getElementById("nuzlockeSpritePreview");
const nuzlockeTypesPreview = document.getElementById("nuzlockeTypesPreview");
const editPairEditorCard = document.getElementById("editPairEditorCard");
const editPairForm = document.getElementById("editPairForm");
const editPairEditorTitle = document.getElementById("editPairEditorTitle");
const editPairLocationInput = document.getElementById("editPairLocationInput");
const editPairStatusSelect = document.getElementById("editPairStatusSelect");
const editPairPlayer1Search = document.getElementById("editPairPlayer1SearchInput");
const editPairPlayer2Search = document.getElementById("editPairPlayer2SearchInput");
const editPairPlayer1Preview = document.getElementById("editPairPlayer1SpritePreview");
const editPairPlayer2Preview = document.getElementById("editPairPlayer2SpritePreview");
const editPairPlayer1Types = document.getElementById("editPairPlayer1TypesPreview");
const editPairPlayer2Types = document.getElementById("editPairPlayer2TypesPreview");
const editPairSaveStatus = document.getElementById("editPairSaveStatus");
const saveEditedPairBtn = document.getElementById("saveEditedPair");
const cancelEditPairBtn = document.getElementById("cancelEditPair");

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  }[char]));
}

function getPokemonSpriteUrl(pokemonId) {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemonId}.png`;
}

function renderPokemonTypesMarkup(types) {
  if (!types || types.length === 0) return "";

  return types.map(type => `
    <span class="pokemon-type-badge pokemon-type-${type}">
      ${escapeHtml(type)}
    </span>
  `).join("");
}

function setTypeContainerContent(container, types) {
  if (!container) return;
  container.innerHTML = renderPokemonTypesMarkup(types);
}

async function getPokemonTypesById(pokemonId) {
  if (!pokemonId) return [];
  if (pokemonTypeCache.has(pokemonId)) {
    return pokemonTypeCache.get(pokemonId);
  }

  if (pokemonTypeRequests.has(pokemonId)) {
    return pokemonTypeRequests.get(pokemonId);
  }

  const request = fetch(`https://pokeapi.co/api/v2/pokemon/${pokemonId}`)
    .then(response => {
      if (!response.ok) {
        throw new Error(`Failed to fetch types for Pokemon ${pokemonId}`);
      }

      return response.json();
    })
    .then(data => {
      const types = (data.types || [])
        .sort((a, b) => a.slot - b.slot)
        .map(entry => entry.type.name);

      pokemonTypeCache.set(pokemonId, types);
      pokemonTypeRequests.delete(pokemonId);
      return types;
    })
    .catch(error => {
      console.error(error);
      pokemonTypeRequests.delete(pokemonId);
      return [];
    });

  pokemonTypeRequests.set(pokemonId, request);
  return request;
}

function findPokemonByName(name) {
  return pokemonList.find(
    p => p.name.toLowerCase() === String(name).toLowerCase()
  );
}

async function updatePokemonTypes(container, pokemonId) {
  if (!container) return;

  container.innerHTML = "";
  container.dataset.pokemonId = String(pokemonId);

  const types = await getPokemonTypesById(pokemonId);
  if (container.dataset.pokemonId !== String(pokemonId)) return;
  setTypeContainerContent(container, types);
}

function updateAddPairSelection(inputEl, previewEl, typesEl, pokemon) {
  if (!pokemon) return;

  inputEl.value = pokemon.name;
  inputEl.dataset.pokemonId = String(pokemon.id);

  if (previewEl) {
    previewEl.src = getPokemonSpriteUrl(pokemon.id);
    previewEl.alt = `${pokemon.name} sprite`;
  }

  updatePokemonTypes(typesEl, pokemon.id);
}

function attachAddPairSearch(inputEl, previewEl, typesEl) {
  if (!inputEl) return;

  const dropdown = document.createElement("div");
  dropdown.classList.add("pokemon-dropdown");
  inputEl.parentNode.appendChild(dropdown);

  inputEl.addEventListener("input", () => {
    const query = inputEl.value.toLowerCase();
    dropdown.innerHTML = "";
    delete inputEl.dataset.pokemonId;
    if (typesEl) delete typesEl.dataset.pokemonId;
    setTypeContainerContent(typesEl, []);

    if (previewEl) {
      previewEl.removeAttribute("src");
      previewEl.alt = "";
    }

    if (!query) {
      return;
    }

    const results = pokemonList
      .filter(p => p.name.toLowerCase().includes(query))
      .slice(0, 20);

    results.forEach(p => {
      const item = document.createElement("div");
      item.classList.add("pokemon-item");
      item.textContent = `${p.id}. ${p.name}`;

      item.onclick = () => {
        dropdown.innerHTML = "";
        updateAddPairSelection(inputEl, previewEl, typesEl, p);
      };

      dropdown.appendChild(item);
    });
  });

  inputEl.addEventListener("blur", () => {
    const pokemon = findPokemonByName(inputEl.value.trim());

    if (pokemon) {
      updateAddPairSelection(inputEl, previewEl, typesEl, pokemon);
    }
  });
}

attachAddPairSearch(player1Search, player1Preview, player1TypesPreview);
attachAddPairSearch(player2Search, player2Preview, player2TypesPreview);
attachAddPairSearch(nuzlockeSearchInput, nuzlockeSpritePreview, nuzlockeTypesPreview);
attachAddPairSearch(editPairPlayer1Search, editPairPlayer1Preview, editPairPlayer1Types);
attachAddPairSearch(editPairPlayer2Search, editPairPlayer2Preview, editPairPlayer2Types);

  const saveSearchInput = document.getElementById("saveSearch");

  if (saveSearchInput) {
    saveSearchInput.addEventListener("input", () => {
      const query = saveSearchInput.value.toLowerCase().trim();

      if (!currentEntries || currentEntries.length === 0) return;

      if (query === "") {
        renderSaveCards(currentEntries);
        return;
      }

      const filtered = currentEntries.filter(entry =>
        entry.name.toLowerCase().includes(query)
      );

      renderSaveCards(filtered);
    });
  }

  // ========================
  //  Run button logic
  // ========================
  const enterSoulBtn = document.getElementById("enterSoulLinkButton");
  const enterNuzlockeBtn = document.getElementById("enterNuzlockeButton");

  if (enterSoulBtn) {
    enterSoulBtn.onclick = async () => {
      if (!selectedSaveName) return;

      let result = await window.api.getSoullink(selectedSaveName);
      if (result.success && !result.data) {
        result = await window.api.enableSoullink(selectedSaveName);
      }

      if (result.success && result.data) {
        soulLinkData = result.data;
      } else if (!result.success) {
        alert(result.error || "Unable to open Soul Link.");
        return;
      }

      buildSoulLinkLayout();
      showScreen("screen-soullink");
    };
  }

  if (enterNuzlockeBtn) {
    enterNuzlockeBtn.onclick = async () => {
      if (!selectedSaveName) return;

      let result = await window.api.getNuzlocke(selectedSaveName);
      if (result.success && !result.data) {
        result = await window.api.enableNuzlocke(selectedSaveName);
      }

      if (result.success && result.data) {
        nuzlockeData = result.data;
      } else if (!result.success) {
        alert(result.error || "Unable to open Nuzlocke.");
        return;
      }

      buildNuzlockeLayout();
      showScreen("screen-nuzlocke");
    };
  }

  const soulExitBtn = document.getElementById("soullinkExit");
  if (soulExitBtn) {
    soulExitBtn.onclick = () => {
      showScreen("screen-active");
    };
  }

  const nuzlockeExitBtn = document.getElementById("nuzlockeExit");
  if (nuzlockeExitBtn) {
    nuzlockeExitBtn.onclick = () => {
      showScreen("screen-active");
    };
  }

// ========================
// Add Pair Screen Navigation
// ========================
const addPairBtn = document.getElementById("soullinkAddPair");
const editPairsBtn = document.getElementById("soullinkEditPairs");
const graveyardBtn = document.getElementById("soullinkGraveyard");
const soullinkGraveyardBackBtn = document.getElementById("soullinkGraveyardBack");
const addPairBackBtn = document.getElementById("addPairBack");
const editPairsBackBtn = document.getElementById("editPairsBack");
const editPairsSearchInput = document.getElementById("editPairsSearchInput");
const editPairsFilterSelect = document.getElementById("editPairsFilter");
const editPairsTargetSelect = document.getElementById("editPairsTargetSelect");
const confirmMovePairsBtn = document.getElementById("confirmMovePairs");
const addNuzlockeBtn = document.getElementById("nuzlockeAddPokemon");
const editNuzlockeBtn = document.getElementById("nuzlockeEditPokemon");
const nuzlockeGraveyardBtn = document.getElementById("nuzlockeGraveyard");
const nuzlockeGraveyardBackBtn = document.getElementById("nuzlockeGraveyardBack");
const addNuzlockeBackBtn = document.getElementById("addNuzlockeBack");
const editNuzlockeBackBtn = document.getElementById("editNuzlockeBack");
const editNuzlockeSearchInput = document.getElementById("editNuzlockeSearchInput");
const editNuzlockeFilterSelect = document.getElementById("editNuzlockeFilter");
const editNuzlockeTargetSelect = document.getElementById("editNuzlockeTargetSelect");
const confirmMoveNuzlockeBtn = document.getElementById("confirmMoveNuzlockePokemon");
const confirmAddNuzlockeBtn = document.getElementById("confirmAddNuzlockePokemon");

function setEditPairSaveMessage(message = "", isError = false) {
  if (!editPairSaveStatus) return;

  editPairSaveStatus.textContent = message;
  editPairSaveStatus.classList.toggle("is-error", isError);
}

function clearEditPairPokemonField(inputEl, previewEl, typesEl) {
  if (inputEl) {
    inputEl.value = "";
    delete inputEl.dataset.pokemonId;
    const dropdown = inputEl.parentNode?.querySelector(".pokemon-dropdown");
    if (dropdown) dropdown.innerHTML = "";
  }

  if (previewEl) {
    previewEl.removeAttribute("src");
    previewEl.alt = "";
  }

  if (typesEl) {
    delete typesEl.dataset.pokemonId;
    setTypeContainerContent(typesEl, []);
  }
}

function populateEditPairPokemonField(inputEl, previewEl, typesEl, pokemonName) {
  const pokemon = findPokemonByName(pokemonName);

  if (!pokemon) {
    clearEditPairPokemonField(inputEl, previewEl, typesEl);
    if (inputEl) inputEl.value = pokemonName || "";
    return;
  }

  updateAddPairSelection(inputEl, previewEl, typesEl, pokemon);
}

function closeEditPairEditor() {
  editingPairId = null;
  if (editPairEditorCard) editPairEditorCard.hidden = true;
  if (editPairForm) editPairForm.reset();

  clearEditPairPokemonField(
    editPairPlayer1Search,
    editPairPlayer1Preview,
    editPairPlayer1Types
  );
  clearEditPairPokemonField(
    editPairPlayer2Search,
    editPairPlayer2Preview,
    editPairPlayer2Types
  );
  setEditPairSaveMessage();
}

function openEditPairEditor(pairId, shouldScroll = true) {
  const pair = (soulLinkData?.pairs || []).find(entry =>
    String(entry.id) === String(pairId)
  );

  if (!pair || !editPairEditorCard) return;

  editingPairId = pair.id;
  editPairEditorCard.hidden = false;

  if (editPairEditorTitle) {
    editPairEditorTitle.textContent = `${pair.player1} + ${pair.player2}`;
  }
  if (editPairLocationInput) editPairLocationInput.value = pair.location || "";
  if (editPairStatusSelect) editPairStatusSelect.value = pair.status || "box";

  populateEditPairPokemonField(
    editPairPlayer1Search,
    editPairPlayer1Preview,
    editPairPlayer1Types,
    pair.player1
  );
  populateEditPairPokemonField(
    editPairPlayer2Search,
    editPairPlayer2Preview,
    editPairPlayer2Types,
    pair.player2
  );
  setEditPairSaveMessage();

  if (shouldScroll) {
    editPairEditorCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}

if (addPairBtn) {
  addPairBtn.onclick = () => {
    showScreen("screen-addpair");
  };
}

function openEditPairsScreen(nextFilter = "all") {
  editPairsFilter = nextFilter;
  selectedEditPairIds = new Set();
  closeEditPairEditor();

  if (editPairsFilterSelect) {
    editPairsFilterSelect.value = nextFilter;
  }

  if (editPairsSearchInput) {
    editPairsSearchInput.value = "";
  }

  if (editPairsTargetSelect && nextFilter !== "all") {
    editPairsTargetSelect.value = nextFilter;
  }

  renderEditPairsList();
  showScreen("screen-editpairs");
}

if (editPairsBtn) {
  editPairsBtn.onclick = () => {
    openEditPairsScreen("all");
  };
}

function openEditNuzlockeScreen(nextFilter = "all") {
  editNuzlockeFilter = nextFilter;
  selectedNuzlockeIds = new Set();

  if (editNuzlockeFilterSelect) {
    editNuzlockeFilterSelect.value = nextFilter;
  }

  if (editNuzlockeSearchInput) {
    editNuzlockeSearchInput.value = "";
  }

  if (editNuzlockeTargetSelect && nextFilter !== "all") {
    editNuzlockeTargetSelect.value = nextFilter;
  }

  renderEditNuzlockeList();
  showScreen("screen-editnuzlocke");
}

if (addNuzlockeBtn) {
  addNuzlockeBtn.onclick = () => {
    showScreen("screen-addnuzlocke");
  };
}

if (editNuzlockeBtn) {
  editNuzlockeBtn.onclick = () => {
    openEditNuzlockeScreen("all");
  };
}

if (graveyardBtn) {
  graveyardBtn.onclick = () => {
    buildSoulLinkGraveyard();
    showScreen("screen-soullink-graveyard");
  };
}

if (nuzlockeGraveyardBtn) {
  nuzlockeGraveyardBtn.onclick = () => {
    buildNuzlockeGraveyard();
    showScreen("screen-nuzlocke-graveyard");
  };
}

if (soullinkGraveyardBackBtn) {
  soullinkGraveyardBackBtn.onclick = () => {
    buildSoulLinkLayout();
    showScreen("screen-soullink");
  };
}

if (nuzlockeGraveyardBackBtn) {
  nuzlockeGraveyardBackBtn.onclick = () => {
    buildNuzlockeLayout();
    showScreen("screen-nuzlocke");
  };
}

if (addPairBackBtn) {
  addPairBackBtn.onclick = () => {
    showScreen("screen-soullink");
  };
}

if (editPairsBackBtn) {
  editPairsBackBtn.onclick = () => {
    closeEditPairEditor();
    showScreen("screen-soullink");
  };
}

if (cancelEditPairBtn) {
  cancelEditPairBtn.onclick = () => {
    closeEditPairEditor();
  };
}

if (addNuzlockeBackBtn) {
  addNuzlockeBackBtn.onclick = () => {
    showScreen("screen-nuzlocke");
  };
}

if (editNuzlockeBackBtn) {
  editNuzlockeBackBtn.onclick = () => {
    showScreen("screen-nuzlocke");
  };
}

if (editPairsSearchInput) {
  editPairsSearchInput.addEventListener("input", () => {
    renderEditPairsList();
  });
}

if (editPairsFilterSelect) {
  editPairsFilterSelect.addEventListener("change", () => {
    editPairsFilter = editPairsFilterSelect.value;
    renderEditPairsList();
  });
}

if (editPairForm) {
  editPairForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (!selectedSaveName) {
      setEditPairSaveMessage("No active save selected.", true);
      return;
    }

    if (editingPairId === null) {
      setEditPairSaveMessage("Choose a pair to edit.", true);
      return;
    }

    const player1 = findPokemonByName(editPairPlayer1Search?.value?.trim());
    const player2 = findPokemonByName(editPairPlayer2Search?.value?.trim());
    const location = editPairLocationInput?.value?.trim();
    const status = editPairStatusSelect?.value;

    if (!player1 || !player2) {
      setEditPairSaveMessage(
        "Choose a valid Pokémon from the search results for each player.",
        true
      );
      return;
    }

    if (!location) {
      setEditPairSaveMessage("Enter where the pair was caught.", true);
      return;
    }

    const pairId = editingPairId;
    if (saveEditedPairBtn) saveEditedPairBtn.disabled = true;
    setEditPairSaveMessage("Saving…");

    try {
      const result = await window.api.updateSoullinkPair(
        selectedSaveName,
        pairId,
        {
          location,
          player1: player1.name,
          player2: player2.name,
          status
        }
      );

      if (!result.success) {
        setEditPairSaveMessage(result.error || "Failed to update pair.", true);
        return;
      }

      await refreshSoulLinkData();
      selectedEditPairIds.delete(pairId);
      renderEditPairsList();
      buildSoulLinkLayout();

      if (String(editingPairId) === String(pairId)) {
        openEditPairEditor(pairId, false);
        setEditPairSaveMessage("Pair updated.");
      }
    } catch (error) {
      setEditPairSaveMessage(error.message || "Failed to update pair.", true);
    } finally {
      if (saveEditedPairBtn) saveEditedPairBtn.disabled = false;
    }
  });
}

if (editNuzlockeSearchInput) {
  editNuzlockeSearchInput.addEventListener("input", () => {
    renderEditNuzlockeList();
  });
}

if (editNuzlockeFilterSelect) {
  editNuzlockeFilterSelect.addEventListener("change", () => {
    editNuzlockeFilter = editNuzlockeFilterSelect.value;
    renderEditNuzlockeList();
  });
}

// ========================
// Add Pair Button Logic
// ========================
const addPairConfirmBtn = document.getElementById("confirmAddPair");

if (addPairConfirmBtn) {
  addPairConfirmBtn.onclick = async () => {
    const location = document.getElementById("pairLocationInput")?.value?.trim();
    const player1 = document.getElementById("player1SearchInput")?.value?.trim();
    const player2 = document.getElementById("player2SearchInput")?.value?.trim();
    const status = document.getElementById("pairStatusSelect")?.value;

    if (!selectedSaveName) {
      alert("No active save selected.");
      return;
    }

    if (!location || !player1 || !player2) {
      alert("Please complete all fields.");
      return;
    }

    const result = await window.api.addSoullinkPair(
      selectedSaveName,
      {
        location,
        player1,
        player2,
        status
      }
    );

    if (!result.success) {
      alert(result.error);
      return;
    }

    alert("Soul Link pair added!");
    await refreshSoulLinkData();

    showScreen("screen-soullink");
    buildSoulLinkLayout();
  };
}

if (confirmMovePairsBtn) {
  confirmMovePairsBtn.onclick = async () => {
    if (!selectedSaveName) {
      alert("No active save selected.");
      return;
    }

    const pairIds = Array.from(selectedEditPairIds);
    if (pairIds.length === 0) {
      alert("Select at least one pair to move.");
      return;
    }

    const targetStatus = editPairsTargetSelect?.value || "box";

    for (const pairId of pairIds) {
      const result = await window.api.moveSoullinkPair(
        selectedSaveName,
        pairId,
        targetStatus
      );

      if (!result.success) {
        alert(result.error || "Failed to move pair.");
        return;
      }
    }

    await refreshSoulLinkData();
    const movedOpenPair = pairIds.some(pairId =>
      editingPairId !== null && String(pairId) === String(editingPairId)
    );
    if (movedOpenPair) closeEditPairEditor();
    selectedEditPairIds = new Set();
    editPairsFilter = targetStatus;

    if (editPairsFilterSelect) {
      editPairsFilterSelect.value = targetStatus;
    }

    renderEditPairsList();
    buildSoulLinkLayout();
  };
}

if (confirmAddNuzlockeBtn) {
  confirmAddNuzlockeBtn.onclick = async () => {
    const location = document.getElementById("nuzlockeLocationInput")?.value?.trim();
    const name = document.getElementById("nuzlockeSearchInput")?.value?.trim();
    const status = document.getElementById("nuzlockeStatusSelect")?.value;

    if (!selectedSaveName) {
      alert("No active save selected.");
      return;
    }

    if (!location || !name) {
      alert("Please complete all fields.");
      return;
    }

    const result = await window.api.addNuzlockePokemon(
      selectedSaveName,
      {
        location,
        name,
        status
      }
    );

    if (!result.success) {
      alert(result.error);
      return;
    }

    alert("Nuzlocke Pokemon added!");
    await refreshNuzlockeData();

    showScreen("screen-nuzlocke");
    buildNuzlockeLayout();
  };
}

if (confirmMoveNuzlockeBtn) {
  confirmMoveNuzlockeBtn.onclick = async () => {
    if (!selectedSaveName) {
      alert("No active save selected.");
      return;
    }

    const pokemonIds = Array.from(selectedNuzlockeIds);
    if (pokemonIds.length === 0) {
      alert("Select at least one Pokemon to move.");
      return;
    }

    const targetStatus = editNuzlockeTargetSelect?.value || "box";

    for (const pokemonId of pokemonIds) {
      const result = await window.api.moveNuzlockePokemon(
        selectedSaveName,
        pokemonId,
        targetStatus
      );

      if (!result.success) {
        alert(result.error || "Failed to move Pokemon.");
        return;
      }
    }

    await refreshNuzlockeData();
    selectedNuzlockeIds = new Set();
    editNuzlockeFilter = targetStatus;

    if (editNuzlockeFilterSelect) {
      editNuzlockeFilterSelect.value = targetStatus;
    }

    renderEditNuzlockeList();
    buildNuzlockeLayout();
  };
}

  async function refreshSoulLinkData() {
    if (!selectedSaveName) return;

    const refresh = await window.api.getSoullink(selectedSaveName);
    if (refresh.success && refresh.data) {
      soulLinkData = refresh.data;
    }
  }

  async function refreshNuzlockeData() {
    if (!selectedSaveName) return;

    const refresh = await window.api.getNuzlocke(selectedSaveName);
    if (refresh.success && refresh.data) {
      nuzlockeData = refresh.data;
    }
  }

  function getPairSpriteId(name) {
    return findPokemonByName(name)?.id || 1;
  }

  function getSoullinkStatusLabel(status) {
    if (status === "party") return "Party";
    if (status === "box") return "Box";
    if (status === "dead") return "Graveyard";
    return status;
  }

  const managerStatusOrder = { party: 0, box: 1, dead: 2 };
  const boxColumnCount = 3;
  const defaultBoxRows = 4;
  const defaultBoxSlots = boxColumnCount * defaultBoxRows;

  function sortByManagerStatus(entries) {
    return entries
      .map((entry, index) => ({ entry, index }))
      .sort((left, right) => {
        const statusDifference =
          (managerStatusOrder[left.entry.status] ?? 99) -
          (managerStatusOrder[right.entry.status] ?? 99);
        return statusDifference || left.index - right.index;
      })
      .map(item => item.entry);
  }

  function appendEditStatusHeading(list, status) {
    const heading = document.createElement("h2");
    heading.className = "edit-status-heading";
    heading.textContent = getSoullinkStatusLabel(status);
    list.appendChild(heading);
  }

  function getBoxSlotCount(itemCount) {
    return Math.max(
      defaultBoxSlots,
      Math.ceil(itemCount / boxColumnCount) * boxColumnCount
    );
  }

  function renderEditNuzlockeList() {
    const list = document.getElementById("editNuzlockeList");
    if (!list) return;

    const searchTerm = editNuzlockeSearchInput?.value?.trim().toLowerCase() || "";
    const pokemon = sortByManagerStatus((nuzlockeData?.pokemon || []).filter(entry => {
      const matchesFilter =
        editNuzlockeFilter === "all" || entry.status === editNuzlockeFilter;
      const matchesSearch =
        !searchTerm ||
        entry.name.toLowerCase().includes(searchTerm) ||
        (entry.location || "").toLowerCase().includes(searchTerm);

      return matchesFilter && matchesSearch;
    }));

    list.innerHTML = "";

    if (pokemon.length === 0) {
      list.innerHTML = `
        <div class="edit-pairs-empty">
          No Pokemon match the current filter.
        </div>
      `;
      return;
    }

    let previousStatus = null;
    pokemon.forEach(entry => {
      if (editNuzlockeFilter === "all" && entry.status !== previousStatus) {
        appendEditStatusHeading(list, entry.status);
        previousStatus = entry.status;
      }
      const card = document.createElement("label");
      card.classList.add("edit-pair-card");

      const pokemonId = getPairSpriteId(entry.name);
      const checked = selectedNuzlockeIds.has(entry.id) ? "checked" : "";

      card.innerHTML = `
        <input type="checkbox" class="edit-pair-select" ${checked}>

        <div class="edit-pair-main">
          <div class="edit-pair-members">
            <div class="edit-pair-member">
              <img src="${getPokemonSpriteUrl(pokemonId)}">
              <span>${entry.name}</span>
            </div>
          </div>

          <div class="pokemon-types-inline" data-pokemon-id="${pokemonId}"></div>

          <div class="edit-pair-meta">
            <span class="edit-pair-location">${entry.location || "Unknown location"}</span>
            <span class="edit-pair-status">Currently in ${getSoullinkStatusLabel(entry.status)}</span>
          </div>
        </div>
      `;

      const checkbox = card.querySelector(".edit-pair-select");
      if (checkbox) {
        checkbox.addEventListener("change", () => {
          if (checkbox.checked) {
            selectedNuzlockeIds.add(entry.id);
          } else {
            selectedNuzlockeIds.delete(entry.id);
          }
        });
      }

      card.querySelectorAll(".pokemon-types-inline").forEach(typeEl => {
        updatePokemonTypes(typeEl, Number(typeEl.dataset.pokemonId));
      });

      list.appendChild(card);
    });
  }

  function renderEditPairsList() {
    const list = document.getElementById("editPairsList");
    if (!list) return;

    const searchTerm = editPairsSearchInput?.value?.trim().toLowerCase() || "";
    const pairs = sortByManagerStatus((soulLinkData?.pairs || []).filter(pair => {
      const matchesFilter =
        editPairsFilter === "all" || pair.status === editPairsFilter;
      const matchesSearch =
        !searchTerm ||
        pair.player1.toLowerCase().includes(searchTerm) ||
        pair.player2.toLowerCase().includes(searchTerm) ||
        (pair.location || "").toLowerCase().includes(searchTerm);

      return matchesFilter && matchesSearch;
    }));

    list.innerHTML = "";

    if (pairs.length === 0) {
      list.innerHTML = `
        <div class="edit-pairs-empty">
          No pairs match the current filter.
        </div>
      `;
      return;
    }

    let previousStatus = null;
    pairs.forEach(pair => {
      if (editPairsFilter === "all" && pair.status !== previousStatus) {
        appendEditStatusHeading(list, pair.status);
        previousStatus = pair.status;
      }
      const card = document.createElement("div");
      card.classList.add("edit-pair-card");
      card.classList.toggle(
        "is-editing",
        editingPairId !== null && String(editingPairId) === String(pair.id)
      );

      const p1Id = getPairSpriteId(pair.player1);
      const p2Id = getPairSpriteId(pair.player2);
      const checked = selectedEditPairIds.has(pair.id) ? "checked" : "";
      const player1Name = escapeHtml(pair.player1);
      const player2Name = escapeHtml(pair.player2);
      const pairLabel = escapeHtml(`${pair.player1} and ${pair.player2}`);

      card.innerHTML = `
        <input
          type="checkbox"
          class="edit-pair-select"
          data-pair-id="${escapeHtml(pair.id)}"
          aria-label="Select ${pairLabel}"
          ${checked}
        >

        <div class="edit-pair-main">
          <div class="edit-pair-members">
            <div class="edit-pair-member">
              <img src="${getPokemonSpriteUrl(p1Id)}" alt="">
              <span>${player1Name}</span>
            </div>

            <div class="edit-pair-chain">⛓</div>

            <div class="edit-pair-member">
              <img src="${getPokemonSpriteUrl(p2Id)}" alt="">
              <span>${player2Name}</span>
            </div>
          </div>

          <div class="edit-pair-meta">
            <span class="edit-pair-location">${escapeHtml(pair.location || "Unknown location")}</span>
            <span class="edit-pair-status">Currently in ${escapeHtml(getSoullinkStatusLabel(pair.status))}</span>
          </div>
        </div>

        <div class="edit-pair-card-actions">
          <button type="button" class="edit-pair-button secondary">Edit Pair</button>
        </div>
      `;

      const checkbox = card.querySelector(".edit-pair-select");
      if (checkbox) {
        checkbox.addEventListener("change", () => {
          if (checkbox.checked) {
            selectedEditPairIds.add(pair.id);
          } else {
            selectedEditPairIds.delete(pair.id);
          }
        });
      }

      const editButton = card.querySelector(".edit-pair-button");
      if (editButton) {
        editButton.addEventListener("click", () => {
          openEditPairEditor(pair.id);
          renderEditPairsList();
        });
      }

      list.appendChild(card);
    });
  }

  // --- Run tracker layout helpers ---
  function getEntryMembers(entry, isPair) {
    return isPair ? [entry.player1, entry.player2] : [entry.name];
  }

  function renderMember(name, layout) {
    const pokemonId = getPairSpriteId(name);
    const memberClass = layout === "party" ? "party-member" : "box-member";
    const nameClass = layout === "party" ? "" : " class=\"box-name\"";
    const imageClass = layout === "party" ? "" : " class=\"box-pokemon\"";
    return `
      <div class="${memberClass}">
        <img${imageClass} src="${getPokemonSpriteUrl(pokemonId)}" alt="">
        <div${nameClass}>${escapeHtml(name)}</div>
        <div class="pokemon-types-inline" data-pokemon-id="${pokemonId}"></div>
      </div>`;
  }

  function activateTrackerCard(slot, deleteSelector, onDelete) {
    slot.querySelector(deleteSelector)?.addEventListener("click", onDelete);
    slot.querySelectorAll(".pokemon-types-inline").forEach(typeElement => {
      updatePokemonTypes(typeElement, Number(typeElement.dataset.pokemonId));
    });
    return slot;
  }

  function createTrackerSlot(entry, { layout, isPair, permanent = false, onDelete }) {
    const slot = document.createElement("div");
    slot.className = `soullink-${layout}-slot`;

    if (!entry) {
      slot.classList.add("is-empty");
      slot.innerHTML = `<div class="${layout}-empty">Empty</div>`;
      return slot;
    }

    const members = getEntryMembers(entry, isPair);
    const memberMarkup = members.map(name => renderMember(name, layout));
    const deleteLabel = `Delete ${members.join(" and ")}${permanent ? " permanently" : ""}`;
    const deleteClass = `${layout}-delete`;
    const cardClasses = `${layout}-pair${isPair ? "" : ` nuzlocke-${layout === "box" ? "box-" : ""}card`}`;
    const chainMarkup = layout === "party"
      ? `<div class="party-chain"><div class="party-location">${escapeHtml(entry.location || "")}</div>${isPair ? "⛓" : ""}</div>`
      : isPair
        ? `<div class="box-members">${memberMarkup[0]}<div class="box-chain">⛓</div>${memberMarkup[1]}</div>`
        : memberMarkup[0];

    slot.innerHTML = `
      <div class="${cardClasses}">
        <div class="pair-controls">
          <button class="${deleteClass}" aria-label="${escapeHtml(deleteLabel)}">✕</button>
        </div>
        ${layout === "box" ? `<div class="box-location">${escapeHtml(entry.location || "")}</div>` : ""}
        ${layout === "party" ? memberMarkup[0] : chainMarkup}
        ${layout === "party" ? chainMarkup : ""}
        ${layout === "party" && isPair ? memberMarkup[1] : ""}
      </div>`;

    return activateTrackerCard(slot, `.${deleteClass}`, onDelete);
  }

  function renderTrackerGrid({ gridId, entries, layout, isPair, minimumSlots = 0, onDelete }) {
    const grid = document.getElementById(gridId);
    if (!grid) return;

    grid.innerHTML = "";
    const slotCount = Math.max(entries.length, minimumSlots);
    for (let index = 0; index < slotCount; index++) {
      grid.appendChild(createTrackerSlot(entries[index], {
        layout,
        isPair,
        onDelete: () => onDelete(entries[index])
      }));
    }
  }

  function renderGraveyard({ gridId, entries, isPair, emptyMessage, onDelete }) {
    const grid = document.getElementById(gridId);
    if (!grid) return;
    grid.innerHTML = "";

    if (entries.length === 0) {
      grid.innerHTML = `<div class="graveyard-empty">${escapeHtml(emptyMessage)}</div>`;
      return;
    }

    entries.forEach(entry => {
      grid.appendChild(createTrackerSlot(entry, {
        layout: "box",
        isPair,
        permanent: true,
        onDelete: () => onDelete(entry)
      }));
    });
  }

  function buildNuzlockeLayout() {
    buildNuzlockePartyGrid();
    buildNuzlockeBoxGrid();
  }

  function buildNuzlockePartyGrid() {
    renderTrackerGrid({
      gridId: "nuzlockePartyGrid",
      entries: (nuzlockeData?.pokemon || []).filter(entry => entry.status === "party").slice(0, 6),
      layout: "party",
      isPair: false,
      minimumSlots: 6,
      onDelete: async entry => {
        const result = await window.api.deleteNuzlockePokemon(selectedSaveName, entry.id);
        if (result.success) {
          await refreshNuzlockeData();
          buildNuzlockeLayout();
        }
      }
    });
  }

  function buildNuzlockeBoxGrid() {
    const entries = (nuzlockeData?.pokemon || []).filter(entry => entry.status === "box");
    renderTrackerGrid({
      gridId: "nuzlockeBoxGrid",
      entries,
      layout: "box",
      isPair: false,
      minimumSlots: getBoxSlotCount(entries.length),
      onDelete: async entry => {
        const result = await window.api.deleteNuzlockePokemon(selectedSaveName, entry.id);
        if (result.success) {
          await refreshNuzlockeData();
          buildNuzlockeLayout();
        }
      }
    });
  }

  function buildSoulLinkLayout() {
    buildPartyGrid();
    buildBoxGrid();
  }

  function buildPartyGrid() {
    renderTrackerGrid({
      gridId: "soullinkPartyGrid",
      entries: (soulLinkData?.pairs || []).filter(entry => entry.status === "party").slice(0, 6),
      layout: "party",
      isPair: true,
      minimumSlots: 6,
      onDelete: async pair => {
        const result = await window.api.deleteSoullinkPair(selectedSaveName, pair.id);
        if (result.success) {
          await refreshSoulLinkData();
          buildSoulLinkLayout();
        }
      }
    });
  }

  function buildBoxGrid() {
    const entries = (soulLinkData?.pairs || []).filter(entry => entry.status === "box");
    renderTrackerGrid({
      gridId: "soullinkBoxGrid",
      entries,
      layout: "box",
      isPair: true,
      minimumSlots: getBoxSlotCount(entries.length),
      onDelete: async pair => {
        const result = await window.api.deleteSoullinkPair(selectedSaveName, pair.id);
        if (result.success) {
          await refreshSoulLinkData();
          buildSoulLinkLayout();
        }
      }
    });
  }

  function buildSoulLinkGraveyard() {
    renderGraveyard({
      gridId: "soullinkGraveyardGrid",
      entries: (soulLinkData?.pairs || []).filter(entry => entry.status === "dead"),
      isPair: true,
      emptyMessage: "No pairs are in the graveyard.",
      onDelete: async pair => {
        const result = await window.api.deleteSoullinkPair(selectedSaveName, pair.id);
        if (result.success) {
          await refreshSoulLinkData();
          buildSoulLinkGraveyard();
          buildSoulLinkLayout();
        }
      }
    });
  }

  function buildNuzlockeGraveyard() {
    renderGraveyard({
      gridId: "nuzlockeGraveyardGrid",
      entries: (nuzlockeData?.pokemon || []).filter(entry => entry.status === "dead"),
      isPair: false,
      emptyMessage: "No Pokémon are in the graveyard.",
      onDelete: async entry => {
        const result = await window.api.deleteNuzlockePokemon(selectedSaveName, entry.id);
        if (result.success) {
          await refreshNuzlockeData();
          buildNuzlockeGraveyard();
          buildNuzlockeLayout();
        }
      }
    });
  }
});
