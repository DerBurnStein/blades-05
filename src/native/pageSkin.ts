// Steam's own Settings as a page of the purple System blade: the header band with its title, the ruled list with
// the bar of light, silver buttons, green switches and bars, and the coloured buttons below. The rows, their order,
// what they do and how focus moves stay Steam's, so every setting is there, also those Valve adds later.
//
// Only applies while <html> says so (index.ts), and only to colours, fonts, lines, spacing and pictures.
import { alpha, BLADES, mix } from '../config/theme';

/** Steam's page (the end of its address) -> the theme's icon in assets/steam. */
export const PAGE_ICONS: Record<string, string> = {
  system: 'console', internet: 'network', storage: 'memory', bluetooth: 'bluetooth', display: 'display', power: 'power', audio: 'sound', controller: 'controller', keyboard: 'keyboard',
  customization: 'themes', notifications: 'messages', friends: 'chat', downloads: 'download', cloud: 'cloud', ingame: 'games', compatibility: 'tools', family: 'family', remoteplay: 'joystick',
  gamerecording: 'video', home: 'home', library: 'album', store: 'coin', developer: 'setup', security: 'card', account: 'person', accessibility: 'person', interface: 'center', music: 'music', broadcast: 'globe', voice: 'chat',
};
export const PAD_ICONS = ['a', 'b', 'x', 'y'] as const;
export const PAGE = 'data-b5-page';

// Boxes Steam gives a dark background of their own. With dark text they need a light one; a name that is gone does no harm.
const BOXES = ['PwxFK4AU6mU-', 'lOaGpxyh5A8-', '_15Sacy-zxH8-', 'ivnPVBklrC0-', 'qGe1GQebZIg-', 'G57tn4BJPXw-', 'O9URyEnRjtc-', 'sdAv22MJO9o-', 'kG60tdJpyyc-', 'z0k0gBV8FBA-', '_8cX9t4ga0cM-', 'LiQmTm7nq0Q-', 'Br7-oqZ2OHA-', 'JP4VLNv-dIA-', 'i15sc-RqjpY-', 'UwstVrELHZ4-'];
const BUTTONS = ['_0MmUrot5OVQ-', 'TTZ9NSR4SCU-'], NOTES: [string, string][] = [['KfIB-gC6M4M-', '#7db7ff'], ['tZt2e-7lY-E-', '#ffd34d'], ['magKcT1lG-o-', '#ff7a6b']];
const list = (names: string[]) => `:is(${names.map(n => `.${CSS.escape(n)}`).join(',')})`;

export function pageSkin(file: (path: string) => string | null, font: string) {
  const { page, hot, dark, head, foot, ink } = BLADES.system.color, G = `html[${PAGE}=settings]`;
  const RULE = alpha(mix(ink, dark, 0.35), 0.5), DEEP = alpha(ink, 0.82), SHADE = alpha(ink, 0.5), SOFT = alpha(ink, 0.76), LIT = 'text-shadow:.7px .7px .7px #ffffff52!important', INKED = `color:${ink}!important;${LIT}`;
  const PALE = 'color:#fff!important;text-shadow:.7px 1.4px 2px #0000008c!important', TEXT = `${font};font-weight:400!important;text-transform:none!important;letter-spacing:.2px!important`;
  const HEAD = `linear-gradient(180deg,${head[0]},${mix(head[0], head[1], 0.7)} 55%,${head[1]})`, FOOT = `linear-gradient(180deg,${foot[0]},${foot[1]} 60%)`;
  const PAGEBACK = `linear-gradient(180deg,${page[0]} 12%,${page[1]} 40%,${page[2]} 70%,${page[3]} 90%)`;
  /** The strip of light: a bright line above, a dark one with a light rim below. */
  const STRIP = `linear-gradient(90deg,#fff0,#ffffffc0 14%,#fff 40%,#ffffffa8) 0 0/100% 1px no-repeat,linear-gradient(90deg,#0000,${DEEP} 26%,${DEEP} 62%,${SHADE}) 0 100%/100% 1.5px no-repeat,linear-gradient(90deg,#fff0,#ffffff70 17%,#ffffffe8 34%,#fffffff5 41%,#ffffffb8 56%,#ffffff40 82%,#fff0)`;
  const DIM = 'linear-gradient(90deg,#fff0,#ffffff3d 17%,#ffffff70 38%,#ffffff57 56%,#ffffff1f 82%,#fff0)';
  const LINE = `linear-gradient(${RULE},${RULE}) 0 100%/100% 1.4px no-repeat`;
  const SILVER = 'linear-gradient(180deg,#fff,#e6e3ec 48%,#cfcad9 52%,#e9e6ef)', RIM = `border:1px solid ${SHADE}!important`, FOCUS = `box-shadow:0 0 0 2px #fff,0 0 0 3px ${SHADE},0 0 12px 4px #ffffffb0!important`;
  const BOX = `background:linear-gradient(180deg,#ffffff4d,#ffffff29)!important;box-shadow:inset 0 0 0 1px #ffffff80,0 0 0 1px ${RULE}!important;border-color:${RULE}!important`;
  const GREEN = 'linear-gradient(180deg,#e4f7a5,#9bd02f 48%,#74a91a 52%,#a6d943)', KNOB = 'linear-gradient(180deg,#fff,#d5d9d2 50%,#bcc2b8 52%,#e9ece6)', STILL = 'animation-name:none!important;transform:none!important';
  const svg = (name: string) => { const url = file(`steam/${name}.svg`); return url && `url("${url}")`; };

  const D = `${G} {paged.PagedSettingsDialog}{paged.PagedSettingsDialog}`, COL = `${D} {paged.PagedSettingsDialog_PageListColumn}`, ITEM = `${COL} {paged.PagedSettingsDialog_PageListItem}{paged.PagedSettingsDialog_PageListItem}`;
  const ON = ':is(.gpfocus,:focus)', frame = `
${D}{position:relative!important;isolation:isolate;overflow:hidden!important;box-sizing:border-box!important;padding:64px 0 var(--gamepadui-current-footer-height,40px)!important;background:${PAGEBACK}!important}
${D}::before,${D}::after{content:"";position:absolute;z-index:-1;left:18%;top:6%;width:72%;height:80%;pointer-events:none;will-change:transform;background:radial-gradient(closest-side,${alpha(hot, 0.8)},${alpha(hot, 0)});animation:b5-page-light 26s ease-in-out infinite alternate}
${D}::after{left:-6%;top:34%;background:radial-gradient(closest-side,${alpha(dark, 0.62)},${alpha(dark, 0)});animation-duration:34s;animation-direction:alternate-reverse}
${G}[data-b5-still] {paged.PagedSettingsDialog}{paged.PagedSettingsDialog}::before,${G}[data-b5-still] {paged.PagedSettingsDialog}{paged.PagedSettingsDialog}::after{animation-play-state:paused!important}
@keyframes b5-page-light{from{transform:translate(-16%,-8%) rotate(-14deg) scale(.9)}to{transform:translate(20%,14%) rotate(12deg) scale(1.25)}}
${G} #header{opacity:1!important;background:none!important}
${G} #header::before{content:""!important;display:block!important;opacity:1!important;height:64px!important;transition:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;background:${HEAD}!important;border-bottom:1.4px solid ${SHADE};box-shadow:0 1.4px 0 #ffffff38,0 4px 5px ${alpha(ink, 0.16)}}
${G} #header::after{content:"Console Settings";position:absolute;left:23px;top:33px;font-size:22px;line-height:28px;white-space:nowrap;pointer-events:none;${TEXT};${PALE}}
${G} #header{${PALE}}${G} #header *{${font}}
${G} #Footer{background:${FOOT}!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;border-image:none!important;border-top:1.4px solid ${SHADE}!important;box-shadow:0 -1.4px 0 #ffffff33}
${G} #Footer {hint.ActionButtonLabel}{${TEXT};${PALE};font-size:16px!important}`;

  const nav = `
${COL}{min-width:248px!important;max-width:248px!important;padding:0!important;background:none!important}
${COL}::after{content:"";position:absolute;z-index:2;right:0;top:0;bottom:0;width:12px;pointer-events:none;background:linear-gradient(90deg,#fff0 9.2px,#ffffffb0 9.2px 10.6px,#fff0 10.6px),linear-gradient(90deg,#0000,${alpha(ink, 0.2)} 7.4px,${DEEP} 7.6px 9.2px,#0000 9.2px);-webkit-mask:linear-gradient(180deg,#0000,#000 14%,#000 72%,#0000);mask:linear-gradient(180deg,#0000,#000 14%,#000 72%,#0000)}
${COL} {paged.PagedSettingsDialog_Title}{${TEXT};${INKED};padding-top:8px!important}
${COL} {paged.PagedSettingsDialog_PageList}{box-sizing:border-box!important;padding:8px 0 24px!important;scroll-padding:34px 0!important;scroll-snap-type:none!important;scrollbar-width:none}
${ITEM}{${TEXT};${INKED};${STILL};flex:none!important;box-sizing:border-box!important;height:34px!important;margin:0 9px 0 14px!important;padding:0 6px!important;border:0!important;border-radius:0!important;outline:0!important;font-size:17px!important;line-height:32px!important;scroll-margin:0!important;background:${LINE}!important}
${ITEM}:first-child{height:35px!important;padding-top:1px!important;background:linear-gradient(${RULE},${RULE}) 0 0/100% 1.4px no-repeat,${LINE}!important}
${ITEM}{paged.Active}{background:${LINE},${DIM}!important}
${ITEM}${ON}{background:${STRIP}!important}
${ITEM} {paged.ScaledChildren}{${STILL};transition:none!important;height:100%!important;align-items:center!important}
${ITEM} {paged.PageListItem_Icon}{flex:none!important;width:25px!important;height:25px!important;margin:0 11px 0 0!important;color:#fff!important;filter:drop-shadow(-.8px 1.2px 0 ${alpha(ink, 0.6)})}
${ITEM} {paged.PageListItem_Title}{overflow:hidden!important;text-overflow:ellipsis!important}
${ITEM}{paged.DisabledItem}{opacity:.5}
${COL} {paged.Separator}{display:none!important}`
    // The theme's own icon where there is one; Steam's stay for pages Valve adds.
    + Object.entries(PAGE_ICONS).map(([id, name]) => { const url = svg(name), at = `${ITEM}:is([id$="/settings/${id}"],[id*="/settings/${id}/"]) {paged.PageListItem_Icon}`; return url ? `\n${at}{background:${url} 50%/contain no-repeat!important;filter:none!important}${at}>*{display:none!important}` : ''; }).join('')
    + PAD_ICONS.map(b => { const url = svg(`pad-${b}`); return url ? `\n${G} :is(#Footer,.DialogContent) img[src$="button_${b}.svg"]{content:${url}!important}` : ''; }).join('');

  // ── everything that can stand on a page, in a question or in a list that opens ──
  const C = `${D} {paged.PagedSettingDialog_ContentColumn}{paged.PagedSettingDialog_ContentColumn}`, W = `${G} {dialog.ModalPosition}`, A = `${G} :is({paged.PagedSettingDialog_ContentColumn}{paged.PagedSettingDialog_ContentColumn},{dialog.ModalPosition}{dialog.ModalPosition})`;
  const F = `${A} {dialog.Field}{dialog.Field}`, LIT_ROW = `${F}:is(.gpfocus,.gpfocuswithin)`, B = `${A} :is(button.DialogButton.DialogButton,${BUTTONS.map(n => `.${CSS.escape(n)}`).join(',')})`;
  const parts = `
${C}{overflow:hidden!important;background:none!important}
${C} {paged.PagedSettingsDialog_PageContent}{paged.PagedSettingsDialog_PageContent}{background:none!important;padding-top:10px!important;padding-bottom:18px!important;scroll-padding:90px 0 40px!important;scrollbar-width:none}
${C} {paged.PagedSettingsDialog_PageContent}{paged.NoPadding}{padding:0!important}
${A} :is(.DialogContent,.DialogContent_InnerWidth,.DialogBody){${font};color:${ink}!important;background-color:#0000!important}
${A} :is(.DialogHeader,.DialogSubHeader){${TEXT};${INKED};font-size:21px!important;line-height:28px!important}
${A} :is(.DialogBodyText,.DialogLabel,.DialogLabelExplainer,.DialogBody p,.DialogBody h1,.DialogBody h2,.DialogBody h3,.DialogBody span,.DialogBody small,.DialogBody div){color:${ink}!important}
${A} :is(.DialogBodyText,.DialogBody div,.DialogLabel){text-shadow:none}${A} .DialogBody *{font-family:inherit!important}
${A} .DialogControlsSectionHeader{${TEXT};${INKED};font-size:18px!important;line-height:22px!important;padding:8px 0 5px!important;border:0!important;opacity:1!important;background:linear-gradient(90deg,${DEEP},${RULE} 55%,#0000) 0 100%/100% 1.4px no-repeat!important}
${F}{${STILL};${font};color:${ink}!important;margin-top:0!important;margin-bottom:0!important;border:0!important;border-radius:0!important;outline:0!important;box-shadow:none!important;background:${LINE}!important}
${F}::after{content:none!important}
${LIT_ROW}{background:${STRIP}!important}
${F} {dialog.FieldLabel}{${TEXT};${INKED};font-size:17px!important}
${F} {dialog.FieldDescription}{${TEXT};color:${SOFT}!important;font-size:14px!important;line-height:18px!important}
${F}{dialog.Disabled}>*{opacity:.55}
${B}{${TEXT};${INKED};${RIM};border-radius:6px!important;background:${SILVER}!important;box-shadow:inset 0 0 0 1px #ffffffb8,0 1px 2px ${SHADE}!important}
${B} *{color:${ink}!important}
${B}:is(.gpfocus,:focus){${FOCUS}}
${A} button.DialogButton.DialogButton:is([disabled],.Disabled){opacity:.45!important}
${A} button.DialogButton.DialogButton:is(.Primary,.Destructive).gpfocus{background:${SILVER}!important}
${A} {dialog.ToggleRail}{height:auto!important;background:linear-gradient(180deg,#00000070,#00000038)!important;box-shadow:inset 0 1px 2px #0008,0 1px 0 #ffffff80!important;border:0!important}
${A} {dialog.ToggleRail}::before{background:linear-gradient(180deg,#5f8d14,#a2d63a)!important}
${A} {dialog.ToggleSwitch}{background:${KNOB}!important;box-shadow:0 1px 2px #0008!important}
${A} {dialog.Toggle}.gpfocus::after{background:#ffffffb0!important}
${A} {slider.SliderTrack}{--left-track-color:#8cc21f!important;background-color:#00000040!important;box-shadow:inset 0 1px 2px #0007,0 1px 0 #ffffff70!important;border:0!important}
${A} {slider.SliderHandle}{background:${KNOB}!important;box-shadow:0 1px 3px #0009!important}
${A} {slider.SliderNotchTick}{background:${RULE}!important}${A} {slider.SliderNotchTick}{slider.TickActive}{background:#6f9f16!important}
${A} {slider.SliderNotchLabel}{${TEXT};${INKED}}
${A} :is(.DialogInput,.DialogTextInputBase,input:not([type=checkbox]),textarea){${TEXT};color:${ink}!important;${RIM};border-radius:5px!important;background:linear-gradient(180deg,#ffffffb8,#ffffff94)!important;box-shadow:inset 0 1px 3px ${SHADE}!important}
${A} :is(.DialogInput,.DialogTextInputBase,input,textarea):is(:focus,.gpfocus){background:#fff!important;${FOCUS}}
${A} ::placeholder{color:${SOFT}!important}
${A} .DialogCheckbox{border-color:${SHADE}!important;background:#ffffff80!important}
${A} [role=progressbar]{background:#00000038!important;box-shadow:inset 0 1px 2px #0007,0 1px 0 #ffffff70!important;border-radius:5px;overflow:hidden}${A} [role=progressbar]>div{background:${GREEN}!important}
${A} ${list(BOXES)}{${BOX}}
${A} ${list(BOXES)}:is(.gpfocus,.gpfocuswithin){background:${STRIP}!important}
${NOTES.map(([name, color]) => `${A} .${CSS.escape(name)}{border-inline-start:4px solid ${color}!important}`).join('\n')}
${A} [role=tab]:not({dialog.Field}){color:${ink}!important}
${A} a{color:${ink}!important;text-decoration:underline}
${A} :is(.gpfocus,.gpfocuswithin)>svg{color:inherit}`;

  const SHEET = `linear-gradient(180deg,${mix(page[0], '#ffffff', 0.12)},${page[1]} 40%,${page[3]})`, K = `${G} {menu.BasicContextMenuModal}{menu.BasicContextMenuModal}`, O = `${K} {menu.contextMenuItem}{menu.contextMenuItem}`;
  const popups = `
${W}>{dialog.GamepadDialogContent}{dialog.GamepadDialogContent}{${font};color:${ink}!important;border:2px solid #ffffffc4!important;border-radius:9px!important;background:${SHEET}!important;box-shadow:0 0 0 2px ${DEEP},0 8px 34px #000b!important}
${G} .ModalOverlayBackground{background:${alpha(ink, 0.62)}!important}
${K} {menu.contextMenuFade}{opacity:1!important;background:${alpha(ink, 0.5)}!important}
${K} {menu.BasicContextMenuHeader}{${TEXT};${PALE};font-size:20px!important}
${K} {menu.contextMenuContents}{filter:none!important;box-sizing:border-box;border:2px solid #ffffffc4!important;border-radius:9px;background:${SHEET}!important;box-shadow:0 0 0 2px ${DEEP};margin:14px 2px!important;max-height:calc(100% - 28px)!important}
${K} {menu.contextMenuContents}>:first-child{margin-top:6px!important}${K} {menu.contextMenuContents}>:last-child{margin-bottom:6px!important}
${O}{${TEXT};${INKED};min-height:36px;padding:7px 18px!important;font-size:17px!important;background:${LINE}!important}
${O}{menu.Selected}{background:${LINE},${DIM}!important}
${O}:is({menu.Focused},.gpfocus){${INKED};background:${STRIP}!important}
${O}.disabled{opacity:.5}
${O} .contextMenuCheckMark{background:#6f9f16!important}
${K} {menu.ContextMenuSeparator}{background:${RULE}!important}`;
  return { frame: frame + nav, parts, popups };
}
