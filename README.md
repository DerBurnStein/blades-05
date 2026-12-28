# Blades '05

The Xbox 360 "Blades" dashboard (2005 to 2008) as a [ThemeHub](https://github.com/Kaal31/benderthemes) theme for the ROG Xbox Ally, Steam Deck and other handhelds. It replaces Steam's home screen and shows your real Steam library.

![Xbox LIVE blade](docs/screenshots/live.png)

- Five blades: Marketplace, Xbox LIVE, Games, Media and System
- Moving waves and light behind every blade, and ripples when a blade lands or you press A
- The Steam button opens the Guide on the left; the "..." button opens Quick Settings on the right
- Blades sounds, timed so the latch "clunk" lands with the blade
- Your friends, messages, downloads, achievements, store, screenshots, videos and music
- Works entirely from the controller, and by touch

| | |
| --- | --- |
| ![Games](docs/screenshots/games.png) | ![Marketplace](docs/screenshots/marketplace.png) |
| ![Guide](docs/screenshots/guide.png) | ![Quick Settings](docs/screenshots/quick-settings.png) |
| ![Media](docs/screenshots/media.png) | ![System](docs/screenshots/system.png) |

The games in these pictures are made up.

> This is an unofficial fan project. It is not made, approved or supported by Microsoft, Valve or ASUS. Xbox, Xbox 360, Xbox LIVE and their logos belong to Microsoft.

## What you need

- Steam in Gaming Mode on **SteamOS or Bazzite**
- [Decky Loader](https://decky.xyz)
- ThemeHub 1.10.12 or newer

**ROG Xbox Ally:** ThemeHub is a Decky plugin that looks for Steam in Linux folders, and Decky does not officially support Windows. The theme therefore does not run on the Windows that comes with the Ally; it needs SteamOS or [Bazzite](https://docs.bazzite.gg). On Bazzite, `ujust setup-decky` installs Decky.

The theme has been tested in a browser with ThemeHub's own code, **not yet on a handheld**. If something misbehaves on yours, please open an issue.

## Install

1. In ThemeHub, open **Hub → Community**.
2. Add this repository: type `owner/repository` or paste its GitHub address.
3. Choose **Install** on "Blades '05", then **Use theme**.

Install it this way, not by importing the ZIP by hand. ThemeHub only runs the code of themes that came through Community, so an imported ZIP shows up but stays inactive.

ThemeHub downloads without signing in, so this only works while the repository is **public**. It cannot see a private one.

The repository also offers "Blades '05 (synthesised sounds)": the same theme without any recorded sounds.

## Controls

| Button | On a blade | On a page | In a side panel |
| --- | --- | --- | --- |
| Left / right | Previous / next blade | Change a setting, or jump through a long list | Move a slider |
| LB / RB | Previous / next blade | Previous / next tab | |
| Up / down | Move the highlight | Move the highlight | Move the highlight |
| A | Open or play | Open, play or change | Select or change |
| B | Steam's own "back" | Back | Back, then close |
| X | Game details, or Dashboard Settings | Details, where offered | |
| Y | Options for the selected game | Options, where offered | |
| Steam button | Open the Guide | Open the Guide | Close the Guide |
| "..." button | Open Quick Settings | Open Quick Settings | Close Quick Settings |

The legend at the bottom of the screen always shows what the buttons do right now.

## Settings

**System → Dashboard Settings**, or X on most blades:

- **Sounds:** on/off, volume, a switch for each kind of sound, and what happens when a file is missing
- **Steam and ... Buttons:** give either button back to Steam
- **Display:** animations, moving background, 24-hour clock
- **Blades:** blade order, and Xbox or neutral names and logos

## The Steam and "..." buttons

The theme does not read the physical buttons. When either one is pressed, Steam calls a method on its own `MenuStore` (`OpenMainMenu`, `OpenQuickAccessMenu`, `OpenSideMenu` or `ToggleSideMenu`). While the dashboard is on screen, the theme answers those calls with its own panels.

Whichever button your handheld uses for the Steam menu should therefore open the Guide too.

Steam keeps its normal menus when:

- you are in a game or on any other Steam page
- a ThemeHub window is open
- you switched the feature off in the settings

Steam's own menus also stay one step away: **Steam Menu** is at the bottom of the Guide; **Steam Quick Access** and **Decky Plugins** are at the bottom of Quick Settings. The hook is removed when you change to another theme. The code is in [src/input/steamMenus.ts](src/input/steamMenus.ts).

## Sounds

The ten recordings are in [package/sounds/blades](package/sounds/blades):

| File | Plays when |
| --- | --- |
| `cursor.wav` | the highlight moves |
| `select.wav` | you press A or flip a switch |
| `back.wav` | you go back |
| `tier2_enter.wav` | a page opens |
| `guide_open.wav`, `guide_close.wav` | a side panel opens or closes |
| `bladeslide_1.wav` to `bladeslide_4.wav` | a blade slides |

**Where they come from:** they are exact copies from [Kaal31/benderthemes](https://github.com/Kaal31/benderthemes), folder `bundle/sounds/DHT Verified MC360 Blades 1.7.2`, commit `47299af`. That folder credits them to MC360 2.1, a fan-made XBMC skin by Team Blackbolt. Whether they match the console's own files bit for bit has not been checked. They came without a licence. Checksums and details are in [SOURCES.md](package/sounds/blades/SOURCES.md).

The source has no error sound, so the theme makes that one itself. It also makes a stand-in for any file that is missing or damaged; you can choose silence instead in the settings.

### Use your own sounds

- **Same kind of sound:** replace the file and keep its name.
- **Error sound:** add `error.wav`.
- **Another name or format** (`.wav`, `.ogg`, `.mp3`): add the file, then change the entry in [src/audio/cues.ts](src/audio/cues.ts).
- **A new kind of sound:** add an entry in `cues.ts` and a stand-in in [src/audio/synth.ts](src/audio/synth.ts), then call `app.play('name')`.

A blade sound should have its "clunk" about 390 ms in, because that is when the blade lands. If yours differs, change `TIMING.blade` in `src/config/theme.ts`.

ThemeHub's own screens use `pack.json` in the same folder. Rebuild and publish after any change (see below).

## Change names, colours and layout

Everything is in [src/config/theme.ts](src/config/theme.ts):

| To change | Edit |
| --- | --- |
| Names and colours of the blades | `BLADES` |
| Order of the blades | `BLADE_ORDERS` |
| A complete set of alternative names | `LABEL_SETS` (it appears in the settings by itself) |
| Sizes and row heights | `GEOMETRY` |
| Speed of slides and panels | `TIMING`, `EASE` |

What each blade lists is in [src/data/blades.tsx](src/data/blades.tsx).

## How it stays quick

- **Movement:** blades and panels move with CSS transforms.
- **Background:** the waves are drawn at 320 pixels wide, 30 times a second, and only where visible. Without WebGL a simpler CSS version takes over. It can be switched off to save battery.
- **Lists:** only rows near the screen exist, so 2,000 games cost about as much as 20.
- **Sounds:** files are decoded in advance and played through Web Audio. A sound that would come more than 150 ms late is dropped.
- **First use:** both panels and the neighbouring blades are drawn in advance, so the first press is as quick as the next.

## Build and test

Needs Node.js 22 or newer.

```bash
npm install
npm run preview      # opens the theme in a browser with a made-up library
npm run typecheck
npm run pack         # writes dist/blades-05.zip and dist/themehub-catalog.json
npm test
```

Preview keys: arrows, Enter = A, Escape = B, X, Y, Q / E = LB / RB, F1 = Steam button, F2 = "..." button.

`npm test` also needs Google Chrome, Python 3 and a copy of ThemeHub, because it installs and runs the theme with ThemeHub's own code. Set `THEMEHUB` to that folder.

```text
package/        what gets installed: theme.json, sounds, font, icons, preview picture
src/            the theme
  config/       names, colours, sizes, timing, saved preferences
  chrome/       blades, spines, panel frame, moving background
  components/   lists, cards, logos, previews
  pages/        library, friends, store, media, settings and so on
  panels/       Guide and Quick Settings
  input/        Steam and "..." buttons
  audio/        sound table, player, stand-in sounds
  icons/        icon set
preview/        stand-in for ThemeHub in a browser
tools/          build, pack, screenshots, icon export
tests/
```

### Publish a version

1. Raise `version` in `package/theme.json`.
2. Run `node tools/pack.mjs --no-sfx --repo owner/repository`.
3. Create a GitHub release named `v` plus the version, and attach both ZIPs from `dist/`.
4. Copy `dist/themehub-catalog.json` to the root of the `main` branch and push it.

ThemeHub registers the theme from two files: [package/theme.json](package/theme.json), and `themehub-catalog.json`, which tells the Community tab where the ZIPs are.

## Credits

- [ThemeHub](https://github.com/Kaal31/benderthemes) by Kaal31
- Sounds: MC360 2.1 by Team Blackbolt; the originals belong to Microsoft
- Font: [Play](https://fonts.google.com/specimen/Play), SIL Open Font License ([OFL.txt](package/assets/fonts/OFL.txt))
- Icons and logo drawings were made for this theme. The Xbox logos they depict belong to Microsoft.
