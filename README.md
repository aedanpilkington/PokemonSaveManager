# Pokemon Save Manager

Pokemon Save Manager is a desktop app that helps you organise Pokemon saves from different
emulators. You can switch between saves, launch them in your emulator and keep track of Soul Link
or Nuzlocke runs in the same place.

The app currently supports Nintendo DS, Nintendo 3DS and Nintendo Switch emulators. It does not
include any ROMs, emulators or save files, so a new installation will start completely blank.

## Download

| Platform | Download | Requirements |
| --- | --- | --- |
| Windows | [Download the Windows x64 installer](../../releases/latest/download/Pokemon.Save.Manager.Setup.1.0.1.exe) | 64-bit Windows |
| macOS | [Download the Apple Silicon DMG](../../releases/latest/download/Pokemon.Save.Manager-1.0.1-arm64.dmg) | Apple Silicon Mac |

[View the latest release and all available downloads](../../releases/latest).

The installers are not code-signed yet. This means Windows SmartScreen or macOS Gatekeeper may
show a warning when you first open the app. Make sure you only download it from the Releases page
on this repository.

## Main features

- Keep saves from different Pokemon games together in one folder
- Give each save its own name and Pokemon sprite
- Switch the save which is currently active in your emulator
- Launch a registered emulator with your chosen save ready to play
- Copy your latest progress back into the save manager
- Use autosave when switching between saves
- Add games from Citra, melonDS or Ryujinx
- Add custom Citra entries for randomisers or other game variants
- Track Soul Link pairs across your Party, Box and Graveyard
- Track individual Nuzlocke Pokemon in the same way
- Edit Pokemon and Soul Link pairs if they evolve or were entered incorrectly
- Choose between light mode and dark mode

## Setting up the app

A setup guide will appear the first time you open the app. You can open it again from the top of
the Settings page if you need it later.

There are three different locations you will need to choose:

1. **Primary save library:** This is the folder where Pokemon Save Manager keeps all of your named
   saves. Create a new folder for this instead of choosing the live save folder used by your
   emulator.
2. **Game save route:** This is the folder your emulator uses for the save which is currently
   active. For Citra, this will normally be a title save data folder containing a file called
   `main`. Choose the folder itself rather than the `main` file.
3. **Emulator application:** Choose the emulator `.app` on macOS or `.exe` on Windows. Once it has
   been added, it will appear in the **Start emulator with this save active** menu.

If your emulator is missing from that menu, choose **Set up or manage emulators...** to open the
correct part of Settings.

## Adding your first save

Pokemon save files need data created by the game, so the app cannot make a working empty save for
you. Start the game in your emulator at least once before following these steps:

1. Choose a game on the home screen and select **Add Save**.
2. Give the save a name you will recognise.
3. Choose an existing save file created by the game or emulator. Citra and Ryujinx saves may simply
   be called `main`.
4. Open **Manage Saves** and select the save you just added.
5. Check that the correct game has been selected, then choose **Next**.
6. Pick your emulator and select **Start Emulator**.
7. When you finish playing, use **Save Game** to copy your progress back. You can also turn on
   autosave before switching to another save.

It is still a good idea to keep a separate backup of any saves that are important to you.

## Soul Link and Nuzlocke trackers

Once a save is active, you can open its **Soul Link** or **Nuzlocke** tracker.

- Your Party stays on the left so you can always see it
- The Box grows as you add more Pokemon
- The Edit page shows Party entries first, Box entries second and Graveyard entries last
- The Graveyard has its own page where entries can be viewed or removed
- Soul Link pairs can be updated after an evolution, type change or input mistake

Tracker information is linked to the selected save and stored locally on your computer.

## Where your data is stored

The downloadable app does not contain my saves, settings or personal file paths. Every new user
starts with a blank copy and chooses their own folders during setup.

Your settings and tracker information are kept in the normal application data folder for your
computer:

- macOS: `~/Library/Application Support/Pokemon Save Manager/data/`
- Windows: `%APPDATA%\Pokemon Save Manager\data\`

If you previously used Citra Save Manager, the app will try to bring across your existing settings
and any non-empty tracker data when you open the new version for the first time.

## Running from the source code

You will need Node.js and npm installed.

Install the packages and start the app:

```sh
npm install
npm start
```

Run the tests:

```sh
npm test
```

Create an unpacked test build:

```sh
npm run pack
```

Create the macOS DMG and ZIP on a Mac:

```sh
npm run dist
```

Create the Windows x64 installer:

```sh
npm test
npx electron-builder --win nsis --x64
```

Finished builds are placed in the `release/` folder. Personal saves, settings, file paths and
tracker files are not included in the installers.

## Project folders

- `app/`: Pages, styling and interface code
- `lib/`: Shared code for saves, settings and trackers
- `main.js`: Electron setup and communication with the app window
- `preload.js`: The limited set of system features available to the interface
- `tests/`: Regression tests which are not included in the installers
- `data/`: Shared Pokemon reference data used by the app

## Disclaimer

Pokemon Save Manager is an unofficial fan project. It is not connected to or endorsed by Nintendo,
The Pokemon Company, Game Freak, Citra, melonDS or Ryujinx. Pokemon and the related names belong to
their respective owners.
