const { contextBridge, ipcRenderer } = require("electron");

const invoke = channel => (...args) => ipcRenderer.invoke(channel, ...args);

contextBridge.exposeInMainWorld("api", {
  openExternal: invoke("open-external"),
  launchEmulator: invoke("launch-emulator"),
  selectFolder: invoke("select-folder"),
  selectEmulatorExecutable: invoke("select-emulator-executable"),
  selectSaveFile: invoke("select-save-file"),
  importSave: invoke("import-save"),
  readDirectory: invoke("read-directory"),
  activateSave: invoke("activate-save"),
  saveGame: invoke("save-game"),
  getPokemon: invoke("get-pokemon"),
  getSaveSprites: invoke("get-save-sprites"),
  setSaveSprite: invoke("set-save-sprite"),
  getSettings: invoke("get-settings"),
  setSettings: invoke("set-settings"),
  duplicateSave: invoke("duplicate-save"),
  deleteSave: invoke("delete-save"),
  renameSave: invoke("rename-save"),
  getSoullink: invoke("get-soullink"),
  enableSoullink: invoke("enable-soullink"),
  setSoullink: invoke("set-soullink"),
  addSoullinkPair: invoke("addSoullinkPair"),
  deleteSoullinkPair: invoke("deleteSoullinkPair"),
  moveSoullinkPair: invoke("moveSoullinkPair"),
  updateSoullinkPair: invoke("updateSoullinkPair"),
  getNuzlocke: invoke("get-nuzlocke"),
  enableNuzlocke: invoke("enable-nuzlocke"),
  setNuzlocke: invoke("set-nuzlocke"),
  addNuzlockePokemon: invoke("addNuzlockePokemon"),
  deleteNuzlockePokemon: invoke("deleteNuzlockePokemon"),
  moveNuzlockePokemon: invoke("moveNuzlockePokemon")
});
