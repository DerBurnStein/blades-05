// Restyles what Steam draws itself while a game runs or starts: its main menu (Steam button), Quick
// Access ("...") and ThemeHub's launch screen. Its Settings are in pageSkin.ts. Only colours, fonts, lines and backgrounds change.
// Sizes, positions and transitions stay Steam's own, because they open and close the menus.
//
// `{file.Key}` is a class of Steam's (classes.ts). Sizes are Steam's pixels: 854 x 534 on the Deck.
import { expand } from './classes';
import { pageSkin } from './pageSkin';

/** The part of the stylesheet that goes into Steam's window. Invisible, not gone: Steam's menu keeps the controller while ours is open. */
const OURS = `[data-b5-away],html[data-b5-panels=game] [id="Header.Main.Footer"],html[data-b5-panels=game] #Footer{opacity:0!important;pointer-events:none!important}`;

export interface SkinParts { menus: boolean; /** Steam's Settings. */ pages: boolean; /** Our panels may cover Steam's menus. */ panels?: boolean; launch: boolean; brand: 'xbox' | 'plain' }

export function skin(parts: SkinParts, file: (path: string) => string | null, known: Set<string> | null): { css: string; missing: string[] } {
  const url = file('fonts/Play-Regular.ttf'), scratched = file('brushed.png'), orb = file(`orb-${parts.brand}.svg`);
  const metal = scratched ? `url("${scratched}") 0 0/427px auto,` : '', FONT = 'font-family:"B5 Play","Motiva Sans",Helvetica,sans-serif!important;letter-spacing:.2px!important;font-synthesis:none';
  const INK = '#141512', GLYPH = '#4a5046', GREEN = '#3c7d1e', RULE = '#5d605a66';
  const SHEET = `${metal}linear-gradient(180deg,#e4e4e1,#d2d2cf 46%,#dededb)`, WELL = `linear-gradient(180deg,#33372dd9,#25281fd9 40%,#2d3027d9),${metal}#2d3027`;
  const HEAD = `${metal}linear-gradient(180deg,#3f4435,#6c7164 52%,#7f8377 70%,#575b50)`, FOOT = `${metal}linear-gradient(180deg,#454940,#6b6f66 45%,#7d8374)`;
  const line = (y: string) => `linear-gradient(90deg,#0000,#5fae35 24%,#a8ea85 45%,#5fae35 66%,#0000) 0 ${y}/100% 2px no-repeat`;
  /** The bar of light under the selected row, between two green lines. */
  const BAR = `${line('0')},${line('100%')},linear-gradient(90deg,#fff0,#ffffff80 24%,#fffffff2 48%,#ffffff80 74%,#fff0)`;
  const BAR_DARK = `${line('0')},${line('100%')},linear-gradient(90deg,#fff0,#ffffff24 24%,#ffffff47 48%,#ffffff24 74%,#fff0)`;
  const LED = 'radial-gradient(circle at 36% 30%,#f0ffdc,#8fe04e 38%,#4c9f22 72%,#2c6a12)', KNOB = 'radial-gradient(circle at 38% 28%,#fff,#dfe1dc 52%,#a3a79f)';
  const STEEL = 'linear-gradient(90deg,#5e625c,#f1f2f0 45%,#7c807b)', FLAT = 'animation-name:none!important;transform:none!important';
  const DARK_TEXT = `color:${INK}!important;text-shadow:0 1px 0 #ffffff80!important`, PALE_TEXT = 'color:#fff!important;text-shadow:1px 1px 2px #000a!important';

  // ── main menu: the rail with Home, Library, ... ──
  const M = '{mainMenu.Menu}', I = `${M} {mainMenu.Item}`;
  const rail = `
${M}{background:${STEEL} 100% 0/3px 100% no-repeat,linear-gradient(90deg,#0000,#0004) 100% 0/9px 100% no-repeat,${SHEET}!important}
${I}{${FLAT};background:linear-gradient(${RULE},${RULE}) 0 100%/100% 1px no-repeat!important}
${I} {mainMenu.ItemIcon}{color:${GLYPH}!important}
${I} {mainMenu.ItemLabel}{${FONT};${DARK_TEXT}}
${I}{mainMenu.Active} {mainMenu.ItemIcon}{color:${GREEN}!important}
${I}.gpfocus{background:${BAR}!important}
${I}.gpfocus {mainMenu.ItemIcon}{color:${GREEN}!important}
${I} {mainMenu.ActiveDot}{background:${LED}!important;box-shadow:0 0 5px #6fd02f}
${M} {mainMenu.RunnningAppSeparator}{background:linear-gradient(90deg,#0000 2%,#5d605a 50%,#0000 98%)!important}`;

  /** Where the sheet ends in a game: the bowed seam and tube of the theme's own panels. */
  const bow = (x: number) => `M${x} 0Q${x - 40} 50 ${x} 100`, edge = (x: number, color: string, w: number) => `<path d="${bow(x)}" fill="none" stroke="${color}" stroke-width="${w}" vector-effect="non-scaling-stroke"/>`;
  const EDGE = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 100" preserveAspectRatio="none"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#e4e4e1"/><stop offset=".46" stop-color="#d2d2cf"/><stop offset="1" stop-color="#dededb"/></linearGradient></defs>`
    + `${edge(29, '#0004', 9)}${edge(26.5, '#0007', 7)}<path d="${bow(24)}L0 100V0Z" fill="url(#s)"/>${edge(27, '#5e625c', 5.5)}${edge(27, '#c9ccc6', 3.8)}${edge(26.6, '#f7f8f5', 1.6)}${edge(24, '#0d0f0c', 1.8)}</svg>`)}")`;

  // ── main menu in a game: resume, settings, exit and the list of open windows ──
  const N = '{appRunning.NavigationColumn}', R = `${N} {appRunning.NavigationMenuItem}`, BAND = `0 -70px 0 #3f4435,0 -140px 0 #3f4435,0 -210px 0 #3f4435,0 2px 5px #0007`;
  const panel = `
{appRunning.ScrollMask}{appRunning.Visible}{background:#1f221b!important}
${N}{background:${SHEET}!important;border-image:none!important;border-color:#0d0f0c #d8d8d5!important}
${N}::before{content:none!important}
${N} {appRunning.CurrentGameTitle},img{appRunning.CurrentGameLogo}{box-sizing:border-box!important;width:304px!important;height:92px!important;margin:0 -2px 6px!important;padding:12px 22px!important;background:${HEAD}!important;box-shadow:${BAND}!important}
${N} {appRunning.CurrentGameTitle}{${FONT};-webkit-background-clip:border-box!important;-webkit-text-fill-color:#fff!important;font-weight:400!important;font-size:21px!important;text-shadow:1px 1px 2px #000a!important}
${R}{${FONT};${DARK_TEXT};${FLAT};mix-blend-mode:normal!important;background:linear-gradient(${RULE},${RULE}) 0 100%/100% 1px no-repeat!important}
${R}.gpfocus{background:${BAR}!important}
${R}{appRunning.Disabled}{opacity:.5}
${N} {appRunning.NavigationMenuItemSeparator}{height:0!important;margin:4px 0!important}
${R}{appRunning.SwitchAppsTitle}{text-transform:none!important;font-size:14px!important;font-weight:400!important;margin:0 -2px!important;padding:3px 18px!important;color:#fff!important;text-shadow:1px 1px 1px #0009!important;background:linear-gradient(90deg,#50554a,#6f7468 62%,#8c9086)!important}
${R}{appRunning.SelectableAppWindow}{max-width:none!important;padding-left:32px!important}
${R}{appRunning.SelectableAppWindow}:not({appRunning.Active}){color:#3d413a!important}
${R} {appRunning.ActiveDot}{left:12px!important;top:calc(50% - 5px)!important;width:10px!important;height:10px!important;border-radius:50%!important;background:${LED}!important;box-shadow:0 0 5px #6fd02f}
{appRunning.AppColumn}{background:${EDGE} 0 0/36px 100% no-repeat,linear-gradient(180deg,#262a21f2,#181a15f2 50%,#22251df2)!important}`;

  // ── the bars above and below, only while a menu is open over the page ──
  const OPEN = '{glass.BackgroundGlass}{glass.Visible}~';
  const bars = `
${OPEN}[id="Header.Main.Footer"] #header{background:${HEAD}!important;box-shadow:0 1px 4px #000a}
${OPEN}[id="Header.Main.Footer"] #header::before{display:none!important}
${OPEN}#Footer{background:${FOOT}!important;border-image:none!important;border-color:#24271f!important;backdrop-filter:none!important}
${OPEN}#Footer {hint.ActionButtonLabel}{${FONT};${PALE_TEXT};text-transform:none!important;font-weight:400!important;font-size:14px!important}`;

  // ── Quick Access: a silver frame; Steam's own settings on silver, everything else on dark metal ──
  // Plugins often write in white, so their pages must stay dark to be readable.
  const Q = '#QuickAccess-Menu{quickAccess.QuickAccessMenu}{quickAccess.QuickAccessMenu}', T = `${Q} {quickAccess.Tab}`;
  const P = `${Q} {quickAccess.TabGroupPanel}{quickAccess.TabGroupPanel}`, L = `${P}:is(.tab_Settings,.tab_Perf)`, F = '{dialog.Field}', ON = `${F}:is(.gpfocus,.gpfocuswithin)`;
  const quick = `
${Q}{background:${WELL}!important;border:0!important;border-radius:0!important}
${Q} #header{background:${HEAD}!important}${Q} #header::before{display:none!important}
${Q} #Footer{background:${FOOT}!important;border-image:none!important;border-color:#24271f!important}
${Q} #Footer {hint.ActionButtonLabel}{${FONT};${PALE_TEXT};text-transform:none!important;font-weight:400!important;font-size:14px!important}
${Q} {quickAccess.Menu}::before,${Q} {quickAccess.Menu}::after{background:#0d0f0c!important}
${Q} {quickAccess.Tabs}{background:${SHEET}!important;border:0!important}
${Q} {quickAccess.Tabs}::after{width:3px!important;background:${STEEL}!important}
${T}{${FLAT};color:${GLYPH}!important;border:0!important;border-radius:0!important;outline:0!important;box-shadow:none!important;background:linear-gradient(${RULE},${RULE}) 0 100%/100% 1px no-repeat!important}
${T}{quickAccess.Selected}{color:${GREEN}!important;background:linear-gradient(180deg,#8fe04e,#4c9f22) 0 50%/4px 62% no-repeat,linear-gradient(${RULE},${RULE}) 0 100%/100% 1px no-repeat,radial-gradient(ellipse at 50% 50%,#fff,#fffa 45%,#fff0 75%)!important}
${T}.gpfocus,${T}{quickAccess.Selected}.gpfocus{color:${GREEN}!important;background:${BAR}!important}
${Q} {quickAccess.KeyboardButton}{${FLAT};color:${GLYPH}!important;border:0!important;background:none!important}${Q} {quickAccess.KeyboardButton}.gpfocus{background:${BAR}!important}
${Q} {quickAccess.Title}{${FONT};${PALE_TEXT};font-weight:400!important;font-size:20px!important;background:${HEAD}!important;border:0!important;border-radius:0!important;box-shadow:0 -14px 0 #3f4435,0 2px 4px #0008!important}
${P}{${FONT};border:0!important;background:${WELL}!important;color:#eceee9}
${L}{background:${SHEET}!important;color:${INK}!important}
${P} {controls.PanelSectionTitle}{${FONT};color:#fff!important;text-shadow:1px 1px 1px #0009!important;text-transform:none!important;font-weight:400!important;font-size:14px!important;margin:0 -16px 6px!important;padding:4px 16px!important;border:0!important;background:linear-gradient(90deg,#50554a,#6f746899 62%,#8c908600)!important}
${P} {controls.PanelSectionTitle} *,${Q} #header *{${FONT}}
${L} {controls.PanelSectionTitle}{background:linear-gradient(90deg,#50554a,#6f7468 55%,#b4b7b0 88%,#c9cbc600)!important}
${P} ${F}{${FLAT};border-radius:0!important;border:0!important;outline:0!important;box-shadow:none!important;background:none!important}
${P} ${ON}{background:${BAR_DARK}!important}${L} ${ON}{background:${BAR}!important}
${P} ${F}::after{background:#ffffff1f!important}${L} ${F}::after{background:${RULE}!important}
${P} ${F} {dialog.FieldLabel}{${FONT};color:#eceee9!important;font-weight:400!important}${L} ${F} {dialog.FieldLabel}{${DARK_TEXT}}
${P} ${F} {dialog.FieldDescription}{${FONT};color:#b9bdb3!important}${L} ${F} {dialog.FieldDescription}{color:#4b4f47!important}
${P} ${F}{dialog.Disabled}>*{opacity:.55}
${P} {dialog.ToggleRail}{background:#00000059!important;box-shadow:inset 0 1px 3px #000a!important;border:0!important}${L} {dialog.ToggleRail}{background:#8d918a!important}
${P} {dialog.ToggleRail}::before{background:linear-gradient(180deg,#8fe05a,#4c9f22)!important}
${P} {dialog.ToggleSwitch}{background:${KNOB}!important;box-shadow:0 1px 3px #0009!important}
${P} {dialog.Toggle}.gpfocus::after{background:#5fae35!important}
${P} {slider.SliderTrack}{--left-track-color:#5fae35!important;background-color:#00000066!important;box-shadow:inset 0 1px 2px #000a!important;border:0!important}${L} {slider.SliderTrack}{background-color:#8d918a!important}
${P} {slider.SliderHandle}{background:${KNOB}!important;box-shadow:0 1px 4px #000a!important}
${P} {slider.SliderNotchTick}{background:#ffffff38!important}${L} {slider.SliderNotchTick}{background:#8d918a!important}${P} {slider.SliderNotchTick}{slider.TickActive}{background:#5fae35!important}
${P} {slider.SliderNotchLabel}{${FONT};color:#b9bdb3!important;font-weight:400!important}${L} {slider.SliderNotchLabel}{color:#4b4f47!important}
${P} button.DialogButton.DialogButton{${FONT};font-weight:400!important;color:#fff!important;text-shadow:1px 1px 1px #000a!important;background:linear-gradient(180deg,#5c6158,#3c4038)!important;border:1px solid #1a1c17!important;border-radius:5px!important;box-shadow:inset 0 1px 0 #ffffff2e!important}
${L} button.DialogButton.DialogButton{${DARK_TEXT};background:linear-gradient(180deg,#fcfcfb,#cdcfca)!important;border-color:#8a8e88!important}
${P} button.DialogButton.DialogButton.gpfocus{box-shadow:0 0 0 2px #7ed957,inset 0 1px 0 #ffffff80!important}
${L} :is({controls.BatteryPercentageLabel},{controls.BatteryProjectedValue},{controls.BatteryProjectedLabel},{controls.BatteryIcon}){color:${INK}!important}`;
  /** Friends: ThemeHub paints its panel and its group titles dark blue. */
  const social = `
${Q} {quickAccess.HeaderContainer}{background:${HEAD}!important;border:0!important}
${Q} {quickAccess.FriendsListTabPanel}{${FONT};background:none!important;border:0!important;color:#eceee9!important}
${Q} {quickAccess.FriendsTitle}{${FONT};${PALE_TEXT};text-transform:none!important;font-weight:400!important;font-size:14px!important;border:0!important;background:linear-gradient(90deg,#50554a,#6f746899 62%,#8c908600)!important}
${Q} {quickAccess.FriendsTitle}.gpfocus::after{background:#7ed957!important}`;

  // ── starting a game: ThemeHub's screen, and ours after it (launch.ts) ──
  const S = ':is(.dht-launch[data-console=native],.b5-launch)';
  const start = `
.b5-launch{position:fixed;inset:0;display:grid;place-items:center;overflow:hidden;opacity:1;transition:opacity 180ms linear}.b5-launch[data-off=true]{opacity:0;pointer-events:none}
${S}{${FONT};color:${INK}!important;background:radial-gradient(ellipse 62% 74% at 50% 47%,#fff,#eeefec 46%,#cfd1cc)!important}
${S}::before,${S}::after{content:"";position:absolute;left:0;right:0;height:11%}
${S}::before{top:0;background:${HEAD};box-shadow:0 2px 6px #0008}${S}::after{bottom:0;background:${FOOT};box-shadow:0 -2px 6px #0008}
.dht-launch[data-console=native]>:first-child:not(.dht-launch-panel),.dht-launch[data-console=native] .dht-launch-panel>:first-child:not(h1){display:none!important}
${S} .dht-launch-panel{display:grid!important;justify-items:center;border:0!important;box-shadow:none!important;background:none!important;max-width:none!important}
${S} .dht-launch-loader{order:-1;position:relative;width:150px!important;height:150px!important;margin:0 0 26px!important;border:0!important;border-radius:50%!important;animation:none!important;box-shadow:none!important;background:${orb ? `url("${orb}") 50%/contain no-repeat` : LED}!important}
${S} .dht-launch-loader i{position:absolute;inset:0!important;width:auto!important;height:auto!important;margin:0!important;border:2px solid #7cc43f!important;border-radius:50%!important;background:none!important;box-shadow:none!important;opacity:0;transform:none;will-change:transform,opacity;animation:b5-start 3.2s cubic-bezier(.2,.5,.5,1) infinite!important}
${S} .dht-launch-loader i:nth-child(2){animation-delay:.8s!important}${S} .dht-launch-loader i:nth-child(3){animation-delay:1.6s!important}${S} .dht-launch-loader i:nth-child(4){animation-delay:2.4s!important}
@keyframes b5-start{0%{transform:scale(.9);opacity:0}12%{opacity:.8}100%{transform:scale(3.1);opacity:0}}
${S}[data-motion=false] .dht-launch-loader i{animation:none!important}
${S} h1{margin:0 0 6px!important;font-size:34px!important;font-weight:400!important;line-height:1.25;text-align:center;${DARK_TEXT}}
${S} p{margin:0 0 22px!important;font-size:19px!important;color:#4b4f47!important;text-align:center}
${S} button{${FONT};color:${INK}!important;font-size:16px!important;padding:8px 22px!important;border:1px solid #8a8e88!important;border-radius:20px!important;background:linear-gradient(180deg,#fdfdfc,#d0d2cd)!important;box-shadow:0 1px 3px #0005,inset 0 1px 0 #fff!important}
.b5-launch-keys{display:flex;gap:14px}${S} button[hidden]{display:none!important}
[data-b5-launch] .dht-launch{visibility:hidden!important}`;

  const missing: string[] = [];
  const part = (name: string, css: string) => { const out = expand(css, known); if (out === null) missing.push(name); return out ?? ''; };
  const face = url ? `@font-face{font-family:"B5 Play";src:url("${url}") format("truetype");font-display:swap}` : '';
  const menus = !parts.menus ? '' : part('Steam menu', rail + panel) + part('bars', bars) + part('Quick Access', quick) + part('Friends tab', social);
  // The settings page is dressed completely or not at all: its text is dark, so nothing dark may be left under it.
  const page = parts.pages ? pageSkin(file, FONT) : null, pages = page ? part('Settings', page.frame + page.parts + page.popups) : '';
  const css = menus + (parts.panels ? OURS : '') + (parts.launch ? start : '') + pages;
  return { css: css && face + css, missing };
}
