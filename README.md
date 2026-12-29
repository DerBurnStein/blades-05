# Blades '05

The Xbox 360 "Blades" dashboard (2005 to 2008) as a [ThemeHub](https://github.com/Kaal31/benderthemes) theme for the Steam Deck and other SteamOS handhelds. It replaces Steam's home screen and shows your real Steam library.

![Xbox LIVE blade](docs/screenshots/live.png)

- Five blades: Marketplace, Xbox LIVE, Games, Media and System
- Moving waves and light behind every blade, and a ripple when a blade lands
- The console's own list icons, redrawn from pictures of the 2005 dashboard
- The Steam button opens the Guide on the left; the "..." button opens Quick Settings on the right
- A page for every game, yours or in the store: achievements, pictures, trailer, facts
- The same Guide and Quick Settings over a running game, with a list of its open windows
- Steam's settings dressed as a page of the System blade, and a themed screen while a game starts
- Blades sounds, timed so the latch "clunk" lands with the blade
- Your friends, messages, downloads, achievements, store, screenshots, videos and music
- Works entirely from the controller, and by touch

| | |
| --- | --- |
| ![Games](docs/screenshots/games.png) | ![Marketplace](docs/screenshots/marketplace.png) |
| ![Guide](docs/screenshots/guide.png) | ![Quick Settings](docs/screenshots/quick-settings.png) |
| ![Media](docs/screenshots/media.png) | ![System](docs/screenshots/system.png) |
| ![A game of yours](docs/screenshots/game.png) | ![A game in the store](docs/screenshots/store-game.png) |
| ![The Guide over a game](docs/screenshots/in-game-guide.png) | ![The windows of a running game](docs/screenshots/in-game-windows.png) |
| ![Quick Settings over a game](docs/screenshots/in-game-quick-settings.png) | ![Steam's settings](docs/screenshots/steam-settings.png) |

The games in these pictures are made up. The last picture is a rebuilt page of Steam's settings with Steam's own stylesheets.

> This is an unofficial fan project. It is not made, approved or supported by Microsoft, Valve or ASUS. Xbox, Xbox 360, Xbox LIVE and their logos belong to Microsoft.

## What you need

- Steam in Gaming Mode on **SteamOS or Bazzite**
- [Decky Loader](https://decky.xyz)
- ThemeHub 1.10.12 or newer

The theme is made for the Steam Deck's 1280 x 800 screen and also fits 16:9 screens. On a handheld that comes with Windows, such as the ROG Xbox Ally, it needs SteamOS or [Bazzite](https://docs.bazzite.gg) first: ThemeHub is a Decky plugin, and Decky does not officially support Windows.

**How far it is tested:** version 1.1 runs on a Steam Deck. What version 1.2 adds, above all the panels over a running game and the look of Steam's settings, has been tested in a browser with ThemeHub's code and Steam's stylesheets, **not yet on a handheld**. If something misbehaves on yours, please open an issue.

## Install

1. In ThemeHub, open **Hub → Community**.
2. Add this repository: type `owner/repository` or paste its GitHub address.
3. Choose **Install** on "Blades '05", then **Use theme**.

Install it this way, not by importing the ZIP by hand. ThemeHub only runs the code of themes that came through Community, so an imported ZIP shows up but stays inactive.

ThemeHub downloads without signing in, so this only works while the repository is **public**. It cannot see a private one.

**Updating:** in **Hub → Community**, check this repository for updates, then install the new version.

The repository also offers "Blades '05 (synthesised sounds)": the same theme without any recorded sounds.

## Controls

| Button | On a blade | On a page | In a side panel |
| --- | --- | --- | --- |
| Left / right | Previous / next blade | Change a setting, turn to the next picture or store list, or jump through a long list | Move a slider, or go to the next button |
| LB / RB | Previous / next blade | Previous / next tab | |
| Up / down | Move the highlight | Move the highlight | Move the highlight |
| A | Open or play | Open, play or change | Select or change |
| B | Steam's own "back" | Back | Back, then close |
| X | Sign Out; on Open Tray: game details | Details, where offered | In the Guide: Sign Out |
| Y | On Open Tray: options, or the windows of the running game | Options, where offered | In the Guide: back to the blades |
| Steam button | Open the Guide | Open the Guide | Close the Guide |
| "..." button | Open Quick Settings | Open Quick Settings | Close Quick Settings |

The legend at the bottom of the screen always shows what the buttons do right now.

## What is where

| Blade | Entries |
| --- | --- |
| Marketplace | Spotlight, New Arrivals and Game Store open the theme's store lists. Video Store, Redeem Code and Account Management open Steam's own pages. |
| Xbox LIVE | Inside Xbox opens Steam's news. Friends, and Chat and IM. |
| Games | Your library, achievements and played games. Open Tray starts the game you played last. |
| Media | Music, pictures and videos on this device. Media Center opens Steam's recordings page. |
| System | Console Settings, Memory and Network Settings open Steam's settings in the look of this blade. Family Settings opens Steam Families. |

- **Buying** always happens on Steam's own store page. "Add Microsoft Points" opens your Steam Wallet.
- **Gamerscore** is 10 points for each achievement Steam has loaded. **Rep** starts at three stars and grows with the share of achievements you have earned. **Zone** changes from Recreation to Pro after 1,000 hours of play.
- **Sign Out** (X) offers Steam's home screen, another Steam account, and sleep, restart and power off.
- **Steam Game Page** on a game's page leads to Steam's page for it. Plug-ins such as SteamGridDB and the controller layout are found there.

## While a game is running

- **Open Tray** becomes **Now Playing**. A returns to the game, Y lists its windows.
- **Both buttons** open the theme's own Guide and Quick Settings, over the game and on Steam's own pages. **Performance** in Quick Settings leads to Steam's overlay, frame limit and power settings.
- **Several windows:** programs such as mod managers open more than one. The list is on the "Now Playing" page of both panels. The game itself is always at the top.
- **Pages of the dashboard**, such as your library or friends, open on the dashboard. The game keeps running.
- **Steam's own menus** wear the theme as well, for when you open them. Some pages of the "..." menu stay dark, so that their text remains readable.
- **Starting a game** shows a themed screen until the game's window is there. B leaves it; it also makes way when Steam has something to ask.

If the panels cannot open over a game, Steam's own menu opens instead. The themed menus, settings and launch screen change how Steam's own pages look, so a Steam update can undo them until the theme is updated. Each part can be switched off in the settings.

## Settings

**System → Dashboard Settings**, or **Personal Settings** in the Guide:

- **Sounds:** on/off, volume, a switch for each kind of sound, and what happens when a file is missing
- **Steam and ... Buttons:** give either button back to Steam, everywhere or only in games, and switch the look of Steam's menus, Steam's settings or the launch screen off
- **Display:** animations, moving background, 24-hour clock
- **Blades:** blade order, and Xbox or neutral names and logos

## The Steam and "..." buttons

The theme does not listen to the hardware buttons. When either one is pressed, Steam calls a method on its own `MenuStore` (`OpenMainMenu`, `OpenQuickAccessMenu`, `OpenSideMenu` or `ToggleSideMenu`).

- **On the dashboard**, the theme answers those calls with its own panels.
- **In a game and on Steam's own pages**, Steam opens its menu as always, so that the controller leaves the game. The theme makes that menu invisible, draws its panel in the same place and passes the controller's buttons to it. Decky Loader draws the panel as part of Steam's interface.

Whichever button your handheld uses for the Steam menu should therefore open the Guide too.

Steam's normal menus open when:

- a ThemeHub window is open
- you switched the feature off in the settings
- something in the theme's panel fails

Steam's own menus also stay one step away: **Steam Menu** is in the Guide under **Xbox 360**; **Steam Quick Access** and **Decky Plugins** are at the bottom of Quick Settings. Everything is removed when you change to another theme. The code is in [src/input/steamMenus.ts](src/input/steamMenus.ts) and [src/native/panels.tsx](src/native/panels.tsx).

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

- **Movement:** blades, panels and lists move with CSS transforms, and nothing else is redrawn while they do.
- **Background:** the waves are drawn small, away from the page's own thread, only where visible, and they pause while something slides over them. Without WebGL a simpler CSS version takes over. They can be switched off to save battery.
- **Covers:** each is shrunk once and kept, so scrolling the library does not unpack full-size pictures.
- **Lists:** only rows near the screen exist, so 2,000 games cost about as much as 20.
- **Sounds:** files are decoded in advance and played through Web Audio. A sound that would come more than 150 ms late is dropped.
- **First use:** both panels and the neighbouring blades are drawn in advance, so the first press is as quick as the next. In a game this happens just after it has started.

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
  native/       panels over a game, look of Steam's menus and settings, window list, launch screen
  audio/        sound table, player, stand-in sounds
  icons/        icons, pad buttons, emblem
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
- Icons and logos are drawn in code after pictures of the console. The originals belong to Microsoft. A few icons that the console never had, such as brightness and sleep, were added in the same style.
