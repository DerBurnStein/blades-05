// One stylesheet, rendered inside the theme so it lives and dies with it.
import { EASE, GEOMETRY as G, TIMING } from './config/theme';

export const styles = (file: (path: string) => string | null) => {
  const url = file('fonts/Play-Regular.ttf'), metal = file('brushed.png'), slide = `${TIMING.blade}ms ${EASE.blade}`, page = `${TIMING.page}ms ${EASE.page} 50ms`;
  /** Horizontal scratches of brushed metal: a small picture that repeats (tools/brushed.mjs draws it). */
  const BRUSHED = metal ? `url("${metal}"),` : '';
  return `${url ? `@font-face{font-family:"B5 Play";src:url("${url}") format("truetype");font-display:block}` : ''}
.b5{position:absolute;inset:0;overflow:hidden;font-family:"B5 Play","Segoe UI",Frutiger,"Noto Sans",sans-serif;font-size:25px;letter-spacing:.45px;line-height:33px;color:var(--ink);background:#e4e4e5;user-select:none;-webkit-font-smoothing:antialiased;font-synthesis:none;contain:strict}
.b5[data-over=true]{background:none}
.b5 *{box-sizing:border-box}
.b5 h1,.b5 h2,.b5 dl,.b5 dd,.b5 dt,.b5 p,.b5 hr{margin:0;font-weight:inherit}
.b5-ink{text-shadow:1px 1px 1px #ffffff52}

/* rails and blades */
.b5-rail{position:absolute;top:0;bottom:0;pointer-events:none;will-change:transform;transition:transform ${page},visibility 0s}
.b5-rail[data-side=l]{left:0;width:100px;z-index:29;background:linear-gradient(90deg,#e6e6e6,#d2d2d3 60%,#c4c4c6)}.b5-rail i{position:absolute;inset:0}
.b5-rail[data-side=r]{left:${G.railRight}px;width:150px;z-index:40}
.b5[data-deep=true] .b5-rail[data-side=l]{transform:translateX(-130px)}.b5[data-deep=true] .b5-rail[data-side=r]{transform:translateX(141px)}
.b5-blade,.b5-deep{color:var(--ink)}
.b5-blade{position:absolute;left:0;top:0;height:100%;width:970px;will-change:transform;transition:transform ${slide}}
.b5-blade>.b5-wash{left:44px;clip-path:inset(0)}.b5-blade>.b5-wash>*{margin-left:-44px}
.b5-blade-body{position:absolute;inset:0;transition:opacity 170ms linear ${TIMING.page * 0.72}ms}
.b5-edge{position:absolute;left:0;top:0;width:110px;height:100%;isolation:isolate;pointer-events:none;will-change:transform;transition:transform ${slide}}
/* A page takes the whole screen: the text goes, the blades slide out to both sides over the page's light, its text comes. */
.b5[data-paging=true] .b5-edge{transition:transform ${page},visibility 0s}
.b5[data-deep=true] .b5-blade-body{opacity:0;pointer-events:none;transition:opacity 110ms linear}
.b5[data-deep=true] :is(.b5-blade,.b5-edge,.b5-rail){visibility:hidden}
.b5[data-deep=true] .b5-blade{transition:visibility 0s 200ms}.b5[data-deep=true] :is(.b5-edge,.b5-rail){transition:transform ${page},visibility 0s ${TIMING.page + 90}ms}
.b5-edge>b{position:absolute;z-index:2;left:6px;top:0;width:58px;height:100%;pointer-events:auto;cursor:pointer}
.b5-edge>span{position:absolute;z-index:1;top:18.5%;left:0;writing-mode:vertical-rl;line-height:34px;font-size:23px;letter-spacing:.3px;white-space:nowrap;color:#6b7072;transform-origin:50% 0;transition:transform ${slide},color 200ms}
/* the shape a blade's edge had stays until the next one has covered it */
.b5-shape{position:absolute;inset:0;opacity:0;visibility:hidden;transition:opacity 180ms linear 120ms,visibility 0s 300ms}
.b5-shape[data-on=true]{z-index:1;opacity:1;visibility:inherit;transition:opacity 170ms linear,visibility 0s}
.b5-spine{position:absolute;left:0;top:0;width:110px;height:100%;overflow:visible;display:block}
.b5-spine path{transition:d ${slide},opacity 200ms linear,fill 200ms linear}.sp-step{opacity:0;transition:opacity 200ms linear}.sp-step[data-on=true]{opacity:1}
.sp-fold{fill:url(#b5-fold)}.b5-edge :is(.sp-cast-r,.sp-fold,.sp-tint,.sp-shine),.b5-spine[data-side=r] :is(.sp-cast-l,.sp-seam){opacity:0}
.b5-spine[data-near=true] .sp-cast-r,.b5-spine[data-side=r][data-near=false] .sp-fold,.b5-spine[data-active=true] :is(.sp-tint,.sp-shine){opacity:1}
.sp-tab{fill:url(#b5-tab)}.b5-spine[data-side=r] .sp-tab{fill-opacity:.8}
.sp-line{fill:none;stroke:#6f7577;stroke-width:1.5}.b5-spine[data-active=true] .sp-line{stroke-width:3}
.sp-lip{fill:none;stroke:#fff;stroke-width:1.6;stroke-opacity:.85}
.sp-edge{fill:none;stroke:#0b0d0b;stroke-opacity:.72;stroke-width:3.2}
.sp-rim{fill:none;stroke:#1f2224;stroke-opacity:.62;stroke-width:1.5}

/* moving light */
.b5-wash{position:absolute;left:0;top:0;height:100%;overflow:hidden}
.b5-wash canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block}.b5-wash canvas[hidden]{display:none}
.b5-wash svg{position:absolute;left:0;top:0;display:block}
.b5-drift{position:absolute;left:18%;top:6%;width:72%;height:66%;will-change:transform;animation:b5-drift 26s ease-in-out infinite alternate paused}
.b5-drift-2{left:-6%;top:38%;animation-duration:34s;animation-direction:alternate-reverse}.b5-drift[data-moving=true]{animation-play-state:running}
@keyframes b5-drift{from{transform:translate(-16%,-8%) rotate(-14deg) scale(.9)}to{transform:translate(20%,14%) rotate(12deg) scale(1.25)}}
.b5-ripples{position:absolute;top:50%;pointer-events:none;animation:b5-in 500ms linear}
.b5-ripples i{position:absolute;inset:0;border:2px solid;border-radius:50%;opacity:0;will-change:transform,opacity;animation:b5-ripple 9s linear infinite paused}
.b5-ripples[data-moving=true] i{animation-play-state:running}.b5[data-hold=true] .b5-ripples i{animation-play-state:paused}
@keyframes b5-ripple{0%{transform:scale(.14);opacity:0}14%{opacity:.95}55%{opacity:.6}100%{transform:scale(1);opacity:0}}

/* title, legend, toast */
.b5-title{position:absolute;top:calc(8.9% - 21px);font-size:33px;line-height:42px;color:#fff;text-shadow:1px 2px 3px #0000008c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 6px 0 2px;margin-left:-2px}
.b5-head-info{position:absolute;top:calc(9.1% - 17px);height:34px;display:flex;align-items:center;gap:8px}
.b5-count{position:absolute;left:179px;font-size:22px;line-height:27px;text-shadow:1px 1px 1px #ffffff52}
.b5-legend{position:absolute;top:calc(85.9% - 16px);display:flex;justify-content:space-between;color:#fff;font-size:25px;line-height:32px;text-shadow:1px 2px 2px #00000085;pointer-events:none}
.b5-legend>div{display:grid;grid-auto-rows:33px;align-content:start}.b5-legend>div:last-child{justify-items:end}
.b5-legend span{display:flex;align-items:center;gap:8px;height:33px;white-space:nowrap;cursor:pointer;pointer-events:auto}.b5-legend span[data-off]{pointer-events:none}
.b5-legend [data-btn=y]{margin-left:21px}.b5-legend [data-btn=b]{margin-right:20px}
.b5-blade .b5-legend{left:99px;width:800px}
.b5-toast{position:absolute;left:550px;top:81.6%;z-index:46;height:65px;min-width:188px;max-width:420px;padding:0 26px 0 5px;border-radius:33px;display:flex;align-items:center;gap:10px;color:#fff;font-size:21px;line-height:26px;background:linear-gradient(180deg,#5b615d,#444a47 50%,#3e4441);box-shadow:0 1px 5px #0006,inset 0 0 0 1px #ffffff1f;opacity:0;visibility:hidden;transform:translateY(8px);transition:opacity 260ms linear,transform 320ms ${EASE.out},visibility 0s 320ms;pointer-events:none}
.b5-toast[data-open=true]{opacity:1;visibility:visible;transform:none;transition-delay:0s}.b5-toast span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}

/* list */
.b5-list{position:relative}
.b5-list-empty{display:grid;place-items:center;padding:0 40px;text-align:center}
.b5-list-scroll{position:absolute;inset:0;overflow:hidden auto;scrollbar-width:none;overscroll-behavior:contain}.b5-list-scroll::-webkit-scrollbar{display:none}
.b5-rows{position:relative;margin-right:12px;border-top:2px solid var(--rule)}
.b5-rows,.b5-lane>div,.b5-strip,.b5-ledge>div,.b5-ledge-at{will-change:transform}
.b5-row{position:absolute;left:0;right:0;height:var(--row);display:flex;align-items:center;gap:0;padding:0 10px 2px 9px;cursor:pointer;border-bottom:2px solid var(--rule);contain:layout style}
.b5-row::after{content:"";position:absolute;left:0;right:0;bottom:-3px;height:1px;background:#ffffff38}
.b5-row-icon{flex:none;width:52px;display:flex}
.b5-row-main{flex:1;min-width:0;display:flex;flex-direction:column}
.b5-row-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:26px;text-shadow:1px 1px 1px #ffffff52}
.b5-row-value{font-size:24px;margin-left:14px;max-width:48%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-shadow:1px 1px 1px #ffffff52}
.b5-row-badge{flex:none;margin-left:14px}.b5-row-badge+.b5-row-value{margin:0 40px 0 22px;font-size:26px}
.b5-row-main small{font-size:23px;line-height:30px;opacity:.6;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.b5-row[data-dim=true]>*{opacity:.55}.b5-row[data-dim=true][aria-selected=true]>*{opacity:.78}
.b5-lane{position:absolute;left:0;right:0;top:0;bottom:-16px;overflow:hidden;pointer-events:none}
.b5-strip{position:absolute;left:0;right:0;top:0;height:calc(var(--row) + 2px);background-clip:content-box!important;padding-top:2px;transition:transform ${TIMING.focus}ms ${EASE.out};background:linear-gradient(90deg,#fff0 0,#ffffff70 17%,#ffffffe8 34%,#fffffff5 41%,#ffffffb8 56%,#ffffff40 82%,#fff0 100%)}
.b5-strip::before{content:"";position:absolute;left:0;right:12px;top:2px;height:2px;background:linear-gradient(90deg,#fff0,#ffffffc0 14%,#fff 40%,#ffffffa8 100%)}
.b5-strip::after{content:"";position:absolute;left:0;right:12px;bottom:-14px;height:18px;background:linear-gradient(90deg,#fff0,#ffffffb0 14%,#ffffffe0 40%,#ffffffa8 100%) 0 0/100% 2px no-repeat,linear-gradient(90deg,#0000,var(--deep) 26%,var(--deep) 62%,var(--shade)) 0 2px/100% 2.5px no-repeat,radial-gradient(ellipse 56% 100% at 46% 0,var(--shade),#0000) 0 2px/100% 15px no-repeat}
/* The list is sunk into the page above and below the highlight. Each recess is one box over the full width, so its light
   rim, dark line and soft shade run along the highlight and around the corner without a joint. */
.b5-ledge{--tail:90px;position:absolute;left:0;right:0;top:-10px;bottom:-34px;overflow:hidden;pointer-events:none;-webkit-mask:linear-gradient(180deg,#0000 0,#000 58px,#000 calc(100% - var(--tail)),#0000),linear-gradient(90deg,#0000,#000 24%);-webkit-mask-composite:source-in;mask:linear-gradient(180deg,#0000 0,#000 58px,#000 calc(100% - var(--tail)),#0000),linear-gradient(90deg,#0000,#000 24%);mask-composite:intersect}
.b5-list[data-last=true] .b5-ledge{--tail:24px}
.b5-ledge-at{position:absolute;left:0;right:0;top:10px;transition:transform ${TIMING.focus}ms ${EASE.out}}
.b5-ledge i{position:absolute;left:-20px;right:3px;height:900px;transition:opacity 150ms linear;border:0 solid #ffffffb0;border-right-width:2px}
.b5-ledge i[data-end=up]{bottom:-4px;border-bottom-width:2px;border-radius:0 0 12px 0;box-shadow:inset 0 -2px 0 var(--rule),inset -8px 0 6px -3px var(--shade),1px 1px 2px #ffffff59}.b5-list[data-first=true] i[data-end=up]{opacity:0}
.b5-ledge i[data-end=down]{top:calc(var(--row) - 2px);border-top-width:2px;border-radius:0 12px 0 0;box-shadow:inset -2.5px 2.5px .5px var(--deep),inset -6px 6px 8px -1px var(--shade),1px -1px 2px #ffffff59}
/* Where a recess draws the line, the row's own rule steps aside. */
.b5-list[data-focused=true]:not([data-plain=true]) :is(.b5-row[aria-selected=true],.b5-row[data-over=true]){border-bottom-color:#0000}.b5-list[data-focused=true]:not([data-plain=true]) :is(.b5-row[aria-selected=true],.b5-row[data-over=true])::after{opacity:0}
.b5-list:not([data-plain=true]) .b5-strip::after{display:none}
/* Above the first row there is no recess: the top rule and its light rim run on to the edge and taper off together. */
.b5-list:not([data-plain=true]) .b5-strip::before{right:3px;top:0;height:4px;opacity:0;transition:opacity 150ms linear;background:linear-gradient(90deg,#fff0,#ffffffc0 14%,#fff 40%,#ffffffa8 84%,#fff0) 0 2px/100% 2px no-repeat,linear-gradient(90deg,var(--rule) 88%,#0000) 0 0/100% 2px no-repeat}
.b5-list[data-first=true]:not([data-plain=true]) .b5-strip::before{opacity:1}.b5-list[data-focused=true][data-first=true]:not([data-plain=true]) .b5-rows{border-top-color:#0000}
.b5-list[data-focused=false] :is(.b5-lane,.b5-ledge){opacity:0}
.b5-list[data-plain=true] .b5-rows{margin-right:0}.b5-list[data-plain=true] .b5-strip{background:linear-gradient(90deg,#fff0 0,#ffffff80 28%,#fffffff2 50%,#ffffff80 72%,#fff0 100%)}
.b5-more{position:absolute;right:22px;fill:var(--ink);fill-opacity:.62;stroke:#ffffffb0;stroke-width:2;stroke-linejoin:round;pointer-events:none}
.b5-more[data-end=top]{top:-19px}.b5-more[data-end=bottom]{bottom:-24px}
.b5-thumb{width:28px;height:40px;flex:none;margin:0 22px 0 2px;box-shadow:0 0 0 1px #0006,0 1px 3px #0005;background:#0002}
.b5-bar{display:block;height:9px;margin-top:-1px;border-radius:5px;overflow:hidden;background:#00000038;box-shadow:inset 0 1px 2px #0007,0 1px 0 #ffffff70}
.b5-bar i{display:block;height:100%;transform-origin:0 50%;transition:transform 160ms linear;background:linear-gradient(180deg,#e4f7a5,#9bd02f 48%,#74a91a 52%,#a6d943)}
.b5-bar[data-wide=true]{height:14px;border-radius:7px;margin:14px 0 10px}
.b5-switch{flex:none;width:50px;height:24px;margin-left:12px;border-radius:12px;padding:2px;background:linear-gradient(180deg,#00000070,#00000038);box-shadow:inset 0 1px 3px #0008,0 1px 0 #ffffff80}
.b5-switch i{display:block;width:24px;height:20px;border-radius:10px;background:linear-gradient(180deg,#fff,#d5d9d2 50%,#bcc2b8 52%,#e9ece6);box-shadow:0 1px 2px #0008;transition:transform 140ms ${EASE.out}}
.b5-switch[data-on=true]{background:linear-gradient(180deg,#5f8d14,#a2d63a)}.b5-switch[data-on=true] i{transform:translateX(22px)}

/* gamercard */
.b5-card{position:relative;height:141px;border-radius:9px;overflow:hidden;cursor:pointer;color:var(--ink);font-size:25px;background:linear-gradient(180deg,#ffffff3d,#ffffff2b);box-shadow:inset 0 0 0 2px #ffffffb5,inset 0 0 12px 2px #ffffff6e,0 0 0 2px var(--rule),0 2px 6px var(--shade)}
.b5-card::before{content:"";position:absolute;inset:0;opacity:0;transition:opacity 140ms linear;background:radial-gradient(ellipse 52% 82% at 52% 88%,#fff,#fffffff0 38%,#ffffff8c 72%,#ffffff40)}
.b5-card[data-focused=true]::before{opacity:1}
.b5-card>*{position:relative}
.b5-card header{height:35px;padding:0 6px 0 14px;display:flex;justify-content:space-between;line-height:36px;font-size:26px;white-space:nowrap;text-shadow:1px 1px 1px #ffffff60;color:var(--ink);background:linear-gradient(180deg,#e8c83a,#cfa613d0);--gold:1;box-shadow:0 1px 0 var(--shade)}
.b5-card header span{overflow:hidden;text-overflow:ellipsis}.b5-card dt{white-space:nowrap}.b5-card .b5-rep{margin:-1px -3px 0 -100px;justify-self:end}.b5-stars{display:block}
.b5-card>div{display:flex;gap:12px;padding:13px 14px 0 15px}
.b5-card dl{flex:1;display:grid;grid-template-columns:1fr auto;grid-auto-rows:32px;margin-top:-10px;line-height:32px;text-shadow:1px 1px 1px #ffffff70}.b5-card dd{text-align:right;font-variant-numeric:tabular-nums}
.b5-g{display:inline-grid;place-items:center;width:27px;height:27px;margin:0 1px 0 -2px;border-radius:50%;font:400 21px/27px "B5 Play",sans-serif;letter-spacing:0;color:#fff;background:#10150f;text-shadow:none;vertical-align:-2px}
.b5-avatar{flex:none;width:79px;height:77px;display:grid;place-items:center;overflow:hidden;background:linear-gradient(160deg,#ffffff70,#00000024);box-shadow:inset 0 0 0 1px #0004;border:3px solid;border-color:#0000004d #ffffff8c #ffffff8c #0000004d}.b5-avatar img{width:100%;height:100%;object-fit:cover}

/* right column */
.b5-preview{animation:b5-in 180ms ${EASE.out}}@keyframes b5-in{from{opacity:0}}
.b5-emblem-box{height:146px;display:grid;place-items:center;padding-top:6px}.b5-emblem{display:grid;justify-items:center;gap:6px}
.b5-lettering text{font-family:"B5 Play",sans-serif;letter-spacing:0}
.b5-preview hr{height:3px;border:0;background:linear-gradient(90deg,#0000,var(--rule) 24%,var(--rule) 66%,#0000) 0 0/100% 2px no-repeat,linear-gradient(90deg,#fff0,#ffffff50 24%,#ffffff50 66%,#fff0) 0 2px/100% 1px no-repeat;margin-bottom:13px}
.b5-preview h2{font-size:26px;line-height:34px;text-shadow:1px 1px 1px #ffffff52;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.b5-copy{text-shadow:1px 1px 1px #ffffff52;overflow-wrap:break-word}.b5-copy p{display:-webkit-box;-webkit-line-clamp:8;-webkit-box-orient:vertical;overflow:hidden}.b5-copy p+p{margin-top:12px}
.b5-points{margin:28px 0 0;padding:0 0 0 18px}.b5-points li::marker{font-size:.8em}
.b5-frame{position:relative;aspect-ratio:16/9;border-radius:8px;overflow:hidden;background:#20241d;box-shadow:0 0 0 2px #ffffffd0,0 0 0 3.5px var(--rule),0 3px 10px 2px var(--shade);margin:4px 4px 20px}
.b5-hero{position:absolute;inset:0;width:100%;height:100%}
.b5-logo{position:absolute;left:5%;bottom:7%;width:56%;height:40%;object-position:0 100%;filter:drop-shadow(0 2px 4px #000a)}
.b5-gloss{position:absolute;inset:0;border-radius:inherit;background:linear-gradient(174deg,#ffffff4a 0%,#ffffff17 34%,#fff0 35%);box-shadow:inset 0 0 14px 3px #ffffff6b}
.b5-preview dl{display:grid;grid-template-columns:auto 1fr;gap:0 16px;font-size:22px;line-height:29px;text-shadow:1px 1px 1px #ffffff52}.b5-preview dt{opacity:.72}
.b5-case{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:8%;text-align:center;color:#fff;font-size:24px;line-height:1.15;text-shadow:0 1px 3px #000a;overflow:hidden}.b5-case.b5-thumb{padding:0}.b5-case.b5-thumb span{display:none}.b5-case.b5-thumb svg{width:22px;height:22px}
.b5-ad{position:absolute;border-radius:9px;overflow:hidden;cursor:pointer;background:linear-gradient(180deg,#d9b9a266,#f7cf9c59);box-shadow:0 0 0 2px var(--rule),0 2px 7px var(--shade)}.b5-ad>svg{position:absolute;right:16px;bottom:12px}
.b5-ad>.b5-gloss,.b5-banner>.b5-gloss{background:none;pointer-events:none;box-shadow:inset 0 0 0 2px #ffffffb8,inset 0 0 0 3px var(--shade),inset 0 0 10px 3px #ffffff52}
:is(.b5-ad,.b5-banner)[data-on=true]{box-shadow:0 0 0 2px #fff,0 0 0 3.5px var(--rule),0 0 18px 6px #ffffffc0}:is(.b5-ad,.b5-banner)[data-on=true]>.b5-gloss{box-shadow:inset 0 0 0 4px #fff,inset 0 0 18px 5px #ffffff96}
.b5-ad-pic{position:absolute;inset:0;background:#fff}.b5-ad-pic img{display:block;width:100%}.b5-ad-pic img+img{transform:scaleY(-1);-webkit-mask:linear-gradient(0deg,#000a,#0000 52%);mask:linear-gradient(0deg,#000a,#0000 52%)}
.b5-ad-pic p{position:absolute;left:0;right:0;bottom:0;padding:34px 16px 13px;display:grid;text-align:center;line-height:31px;background:linear-gradient(180deg,#fff0,#ffffffb0 34px,#fff 80%)}
.b5-ad-pic b{font-size:29px;font-weight:700;color:#e2570c;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.b5-ad-pic span{font-size:23px;color:#59290c}
.b5-tile{position:absolute;left:101px;width:396px;border-radius:9px;cursor:pointer;display:flex;align-items:flex-end;overflow:hidden;padding:0 14px 0 13px;background:linear-gradient(180deg,#ffffff57,#ffffff38 32%,#ffffff12 33%,#ffffff26);box-shadow:inset 0 0 0 2px #ffffff9c,inset 0 0 0 3.5px var(--shade),0 0 0 2px var(--rule),0 1px 0 3px #ffffff30,0 3px 6px var(--shade)}
.b5-tile::before{content:"";position:absolute;inset:0;opacity:0;transition:opacity 140ms linear;background:linear-gradient(90deg,#ffffff38,#ffffff6b 11%,#ffffffde 26%,#fffffff2 60%,#ffffffd9)}.b5-tile[data-on=true]::before{opacity:1}
.b5-tile svg{position:relative;align-self:center}.b5-tile span{position:relative;color:var(--ink);font-size:28px;line-height:36px;margin:0 0 8px 6px;white-space:nowrap;text-shadow:1px 1px 1px #ffffff52}

/* banner and tray */
.b5-banner{position:absolute;border-radius:9px;overflow:hidden;cursor:pointer;box-shadow:0 0 0 2px var(--rule),0 2px 6px var(--shade)}
.b5-banner>div{position:absolute;inset:0;overflow:hidden;display:grid;place-items:center;background:linear-gradient(180deg,#5f6366,#66696c 60%,#6d7174)}
.b5-banner svg{position:relative;margin-left:90px}
.b5-banner>.b5-strip-ad{background:linear-gradient(180deg,#0000 40%,#0006),linear-gradient(90deg,#b01c08,#6d1206 46%,#0c0504 78%)}
.b5-strip-ad img{position:absolute;right:0;top:0;width:57%;height:100%;object-fit:cover;-webkit-mask:linear-gradient(90deg,#0000 4%,#000 34%);mask:linear-gradient(90deg,#0000 4%,#000 34%)}
.b5-strip-ad p{position:absolute;left:30px;top:0;bottom:0;width:42%;display:grid;align-content:center;justify-items:center;text-align:center;line-height:22px;color:#fff;text-shadow:0 1px 3px #000,0 0 6px #000a}
.b5-strip-ad b{font-size:21px;font-weight:400;letter-spacing:0;max-width:100%;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.b5-strip-ad span{font-size:19px}.b5-strip-ad em{font-style:normal;font-size:19px;text-transform:uppercase;color:#ffd21c}
.b5-strip-ad s{position:absolute;left:-34px;top:11px;width:120px;transform:rotate(-38deg);text-align:center;text-decoration:none;font-size:15px;line-height:20px;text-transform:uppercase;color:#1c1500;background:#ffe21c;box-shadow:0 1px 3px #000a}
.b5-originals>svg{position:absolute;inset:0;width:100%;height:100%;margin:0}.b5-originals span{position:relative;font-size:28px;letter-spacing:.1px;white-space:nowrap;color:#fff;text-shadow:0 0 2px #0b2405,0 1px 2px #0b2405,1px 2px 5px #000c}
.b5-tray{position:absolute;left:98px;width:782px;height:76px;display:flex;align-items:center;cursor:pointer}
.b5-tray::before{content:"";position:absolute;left:14px;right:0;top:15px;height:46px;border-radius:23px;background:linear-gradient(90deg,#fff0,#ffffff1a);box-shadow:inset 0 0 0 2px var(--rule),inset 0 0 0 3px #ffffff26,0 1px 0 #ffffff4d}
.b5-tray>i{position:relative;flex:none;width:76px;height:76px;border-radius:50%;display:grid;place-items:center;color:var(--rule);background:#ffffff14;box-shadow:inset 0 0 0 2px var(--rule),inset 0 0 0 3px #ffffff30,0 1px 0 #ffffff4d}
.b5-tray span{position:relative;flex:1;margin-left:14px;font-size:26px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-shadow:1px 1px 1px #ffffff52}.b5-tray small{position:relative;font-size:21px;margin:0 24px 0 14px;opacity:.75;white-space:nowrap}
.b5-tray[data-playing=true]>i{color:var(--ink)}
.b5-tray[data-on=true]::before{background:linear-gradient(90deg,#ffffff40,#fffffff2 40%,#ffffffa0 65%,#ffffff40)}.b5-tray[data-on=true]>i{background:#ffffffb0}

/* full pages */
.b5-deep{position:absolute;inset:0;z-index:20;visibility:hidden;transition:visibility 0s ${TIMING.page + 120}ms}.b5-deep[data-open=true]{visibility:visible;transition:none}
.b5-deep>.b5-wash{opacity:0;animation:b5-in 130ms linear;transition:opacity 170ms linear ${TIMING.page * 0.72}ms}.b5-deep[data-open=true]>.b5-wash{opacity:1;transition:none}
.b5-page{position:absolute;inset:0;transition:opacity 110ms linear;animation:b5-in 200ms linear}
.b5-deep[data-open=false] .b5-page{opacity:0}
.b5-page .b5-title{left:172px;max-width:680px}.b5-page .b5-head-info{right:154px}
.b5-page .b5-legend{left:170px;right:153px}
.b5-page-list{position:absolute;left:165px;width:497px}.b5-page-list[data-plain=true]{width:976px}
.b5-page-preview{position:absolute;left:687px;width:440px;overflow:hidden;padding:6px;margin:-6px}
.b5-tabs{position:absolute;left:0;width:1280px;height:42px;overflow:hidden;-webkit-mask:linear-gradient(90deg,#0000 62px,#000 130px,#000 1040px,#0000 1150px);mask:linear-gradient(90deg,#0000 62px,#000 130px,#000 1040px,#0000 1150px)}
.b5-tabs>div{position:absolute;left:0;top:0;display:flex;gap:58px;will-change:transform;transition:transform 260ms ${EASE.out}}
.b5-tabs span{flex:none;max-width:330px;height:42px;line-height:42px;font-size:27px;letter-spacing:.9px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.72;text-shadow:1px 1px 1px #ffffff52}
.b5-tabs [aria-selected=true]{opacity:1;color:#fff;text-shadow:1px 2px 3px #0000008c,0 0 1px #0006}
/* the store's page */
.b5-hero-banner{position:absolute;left:238px;width:831px;height:94px;border-radius:9px;overflow:hidden;display:grid;place-items:center;background:linear-gradient(180deg,#ffffff4d,#ffffff24 46%,#c9b3a840 47%,#ffffff30);box-shadow:inset 0 0 0 2px #ffffff9c,inset 0 0 0 3.5px var(--shade),0 0 0 2px var(--rule),0 3px 6px var(--shade)}.b5-hero-banner>span{position:absolute;left:100%;top:0;height:100%}.b5-hero-banner>svg{position:relative}
/* a game's page */
.b5-band{position:absolute;left:165px;width:957px;height:148px;border-radius:9px;overflow:hidden;background:var(--deep);box-shadow:0 0 0 2px var(--rule),0 3px 8px var(--shade);animation:b5-in 180ms ${EASE.out}}
.b5-band>.b5-gloss{background:linear-gradient(180deg,#ffffff52,#ffffff1f 42%,#fff0 43%);box-shadow:inset 0 0 0 2px #ffffffb8,inset 0 0 0 3.5px var(--shade),inset 0 0 12px 3px #ffffff40}
.b5-band-art{position:absolute;inset:0;width:100%;height:100%;object-position:50% 28%}.b5-band-shade{position:absolute;inset:0;background:linear-gradient(90deg,#000a,#0006 34%,#0000 62%)}
.b5-band-logo{position:absolute;left:26px;top:22px;width:330px;height:104px;object-position:0 50%;filter:drop-shadow(0 2px 5px #000c)}
.b5-band>b{position:absolute;left:28px;right:300px;bottom:20px;font-size:38px;line-height:44px;font-weight:400;color:#fff;text-shadow:0 2px 6px #000,0 0 2px #000;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.b5-facts{display:flex;flex-direction:column;font-size:22px;line-height:28px}.b5-facts header{flex:none;height:46px;line-height:46px;font-size:25px;display:flex;justify-content:space-between}.b5-facts header em{font-style:normal;color:#fff;text-shadow:0 1px 3px #000a}
.b5-facts>div{flex:none;display:flex;gap:16px;padding:14px 14px 0;border-top:2px solid var(--rule)}.b5-facts>div>span{position:relative;flex:none;width:84px;height:126px;border-radius:4px;overflow:hidden;background:var(--deep);box-shadow:0 0 0 2px #ffffffd0,0 0 0 3.5px var(--rule),0 2px 6px 1px var(--shade)}
.b5-facts>div img,.b5-facts>div .b5-case{width:100%;height:100%;display:block}.b5-facts dl{flex:1;min-width:0;display:grid;grid-template-columns:auto 1fr;gap:0 12px;align-content:start}.b5-facts dt{opacity:.72;white-space:nowrap}.b5-facts dd{text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.b5-facts dd s{opacity:.6;margin-right:8px}
.b5-facts>.b5-bar{flex:none;margin:3px 14px 0}.b5-facts>p{flex:none;padding:0 14px;margin-top:9px;text-align:right}.b5-facts>p>span{float:left;opacity:.72}.b5-detail.b5-facts>.b5-detail-text{margin-top:9px;text-align:left;font-size:20px;line-height:25px;-webkit-line-clamp:2}.b5-detail.b5-facts[data-own=false]>.b5-detail-text{-webkit-line-clamp:4}
.b5[data-h="720"] .b5-detail.b5-facts[data-own=true]>.b5-detail-text{display:none}.b5[data-h="720"] .b5-detail.b5-facts[data-own=false]>.b5-detail-text{-webkit-line-clamp:1}
.b5-trophy{display:block;flex:none;margin:0 13px 0 2px;border-radius:4px;background:var(--shade);box-shadow:0 0 0 1.5px #ffffffb0,0 1px 4px var(--shade)}.b5-preview>.b5-trophy{margin:6px 6px 18px;border-radius:8px}
.b5-shots{position:absolute;left:224px;width:832px;height:468px;border-radius:9px;overflow:hidden;background:var(--deep);box-shadow:0 0 0 2px #ffffffd0,0 0 0 4px var(--rule),0 4px 14px 3px var(--shade)}.b5-shots img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 180ms linear}.b5-shots img[data-on=true]{opacity:1}.b5-shots>.b5-gloss{background:none}
.b5-turn{position:absolute;cursor:pointer;fill:#fff;stroke:var(--rule);stroke-width:2;filter:drop-shadow(0 1px 2px var(--shade))}.b5-turn[data-off=true]{opacity:.25}
.b5-page-list[data-tall=true] .b5-row{padding-left:12px}.b5-page-list[data-tall=true] .b5-thumb{width:67px;height:67px;margin:0 14px 0 0}
.b5-page-preview[data-box=true]{left:664px;width:458px;padding:0;margin:0;overflow:visible}
.b5-detail{height:100%;border-radius:9px;overflow:hidden;font-size:25px;line-height:32px;background:#ffffff1c;box-shadow:inset 0 0 0 2px #ffffff9c,inset 0 0 0 3.5px var(--shade),0 0 0 2px var(--rule),0 1px 0 3px #ffffff30;text-shadow:1px 1px 1px #ffffff40}
.b5-detail header{height:77px;padding:0 14px;line-height:77px;font-size:26px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:linear-gradient(180deg,var(--shade),#ffffff14);background-blend-mode:multiply}
.b5-detail section{padding:6px 14px 0;min-height:75px}.b5-detail section+section{border-top:2px solid var(--rule);animation:b5-in 160ms linear}.b5-detail p{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.b5-detail .b5-detail-text{margin-top:8px;font-size:22px;line-height:28px;white-space:normal;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}
.b5[data-h="720"] .b5-detail .b5-detail-text{-webkit-line-clamp:1}

/* side panels */
.b5-dim{position:absolute;inset:0;z-index:50;background:linear-gradient(180deg,#0a0710,#07060c);opacity:0;pointer-events:none;transition:opacity ${TIMING.panelIn}ms linear}.b5-dim[data-open=true]{opacity:.76;pointer-events:auto}
.b5-panel{--ink:#141512;--rule:#5d605a85;--shade:#2a2c2885;--deep:#232620;--pale:#eceeea;--cast:#33372f;position:absolute;top:0;bottom:0;width:600px;z-index:51;color:var(--ink);visibility:hidden;will-change:transform;transition:transform ${TIMING.panelOut}ms ${EASE.in},visibility 0s ${TIMING.panelOut}ms}
.b5-panel[data-side=left]{left:0;transform:translate3d(-103%,0,0)}.b5-panel[data-side=right]{right:0;transform:translate3d(103%,0,0)}
.b5-panel[data-warm=true]{visibility:visible}
.b5-panel[data-open=true]{visibility:visible;transform:none;transition:transform ${TIMING.panelIn}ms ${EASE.out}}
.b5-sheet{position:absolute;inset:0}.b5-panel[data-side=right] .b5-sheet{transform:scaleX(-1)}
.b5-sheet>div{position:absolute;left:0;top:0;bottom:0;width:528px;background:${BRUSHED}linear-gradient(180deg,#c3c5c1,#b1b3af 46%,#bfc1bd)}
.b5-sheet>div::before,.b5-sheet>div::after{content:"";position:absolute;left:0;right:2px}
.b5-sheet>div::before{top:0;height:13.2%;border-radius:0 0 62px 0/0 0 46px 0;background:${BRUSHED}linear-gradient(180deg,#4b513e,#7c8175 34%,#9c9f97 62%,#656863);box-shadow:0 2px 5px #0007,inset 0 -2px 2px #0005}
.b5-sheet>div::after{bottom:0;height:20.9%;border-radius:0 62px 0 0/0 46px 0 0;background:${BRUSHED}linear-gradient(180deg,#50534e,#7e827a 34%,#9ba191);box-shadow:0 -2px 4px #0005,inset 0 2px 2px #0005}
.b5-frame-edge{position:absolute;left:480px;top:0;width:120px;height:100%;filter:drop-shadow(3px 0 5px #000a)}
.b5-handle{position:absolute;top:0;bottom:0;width:60px;color:#23251f}.b5-panel[data-side=left] .b5-handle{left:506px}.b5-panel[data-side=right] .b5-handle{right:506px}
.b5-handle svg{position:absolute;top:18.6%;left:14px}.b5-handle span{position:absolute;top:47%;left:9px;writing-mode:vertical-rl;transform:translateY(-50%);font-size:22px;line-height:30px;max-height:42%;overflow:hidden;white-space:nowrap}.b5-panel[data-side=right] .b5-handle span{left:auto;right:9px}
.b5-panel-content{position:absolute;top:0;bottom:0;width:414px}.b5-panel[data-side=left] .b5-panel-content{left:80px;width:402px}.b5-panel[data-side=right] .b5-panel-content{right:62px}
.b5-panel-title{position:absolute;left:4px;right:110px;top:calc(10.6% - 19px);font-size:27px;line-height:38px;color:#fff;text-shadow:1px 1px 2px #0009;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.b5-panel-clock{position:absolute;right:2px;top:calc(10.6% - 19px);font-size:23px;line-height:40px;color:#fff;text-shadow:1px 1px 2px #0009}
.b5-panel-page{position:absolute;left:0;right:0;animation:b5-page 200ms ${EASE.out}}@keyframes b5-page{from{opacity:0;transform:translateX(26px)}}.b5-panel-page[data-deeper=false]{animation-name:b5-in}
.b5-panel .b5-row-label,.b5-panel .b5-row-value{font-size:22px;-webkit-text-stroke:.3px;text-shadow:0 1px 0 #ffffff80}.b5-panel .b5-row-value{color:#3d413a}
.b5-panel .b5-row{padding:0 8px 2px 10px}.b5-panel .b5-row-icon{width:42px}.b5-panel .b5-thumb{width:23px;height:33px;margin:0 17px 0 2px}.b5-panel .b5-list-empty{font-size:22px;line-height:29px}
.b5-panel .b5-strip::before{height:3px;top:-1px;background:linear-gradient(90deg,#0000,#7ed957 26%,#c6f7ab 44%,#7ed957 62%,#0000)}
.b5-panel .b5-strip::before,.b5-panel .b5-strip::after{right:0}.b5-panel .b5-strip::after{bottom:-4px;height:6px;background:linear-gradient(90deg,#0000,#5fae35 28%,#a8ea85 45%,#5fae35 62%,#0000) 0 2px/100% 2.5px no-repeat}
.b5-panel .b5-more{right:14px;fill:#dff0d3;fill-opacity:1;stroke:#8b9085}
.b5-panel .b5-legend{left:2px;right:2px;top:calc(82.9% - 14px);font-size:22px}.b5-panel .b5-legend>div{grid-auto-rows:30px}.b5-panel .b5-legend span{height:30px}
.b5-panel .b5-legend [data-btn=y]{margin-left:15px}.b5-panel .b5-legend [data-btn=b]{margin-right:14px}
.b5-guide{display:flex;flex-direction:column;justify-content:space-between;--line:#5f625ebf}
.b5-g-box,.b5-g-bar{border-radius:8px;box-shadow:inset 0 0 0 2px #ffffff75,0 0 0 1.5px var(--line,#5f625ebf),0 1px 0 2.5px #ffffff70}
.b5-g-box{background:linear-gradient(180deg,#8b8e8a70,#a5a8a452)}
.b5-g-card{height:calc(var(--u,1px)*80);display:flex;align-items:center;gap:10px;padding:0 13px}.b5-panel .b5-g-card .b5-avatar{width:67px;height:67px}
.b5-g-card dl{flex:1;display:grid;grid-template-columns:auto 1fr;grid-auto-rows:31px;line-height:31px;font-size:24px;text-shadow:0 1px 0 #ffffff70}.b5-g-card dd{text-align:right}
.b5-g-mail{height:calc(var(--u)*83);padding:2px 10px 9px 17px;display:flex;flex-direction:column}.b5-g-mail h2{font-size:24px;line-height:32px;text-shadow:0 1px 0 #ffffff70}
.b5-g-mail div{flex:1;display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-left:-5px}
.b5-g-button{display:flex;align-items:center;justify-content:space-between;padding:0 18px 0 14px;border-radius:6px;cursor:pointer;background:linear-gradient(180deg,#c9ccc7,#a9ada7 48%,#9b9f99 52%,#b3b7b1);box-shadow:0 0 0 1.5px #61655f,inset 0 0 0 1.5px #e6e9e4b8,0 1px 0 3px #ffffff57}
.b5-g-button b{font-weight:400;font-size:24px;line-height:30px;color:#141512;text-shadow:0 1px 0 #ffffff80}.b5-g-button svg{margin:-4px 0}
.b5-guide [aria-selected=true]:is(.b5-g-button,.b5-g-bar){background:linear-gradient(180deg,#f4faf1,#e0f0d8 48%,#cbe6bf 52%,#e8f6e2);box-shadow:0 0 0 2px #56a62c,inset 0 0 0 2px #d4f7c0,0 0 9px 3px #9be86ca8}
.b5-g-rows>div{height:calc(var(--u)*41);display:flex;align-items:center;justify-content:space-between;padding:0 6px 2px 16px;margin:0 6px;cursor:pointer;font-size:24px;color:var(--ink);border-bottom:2px solid var(--line);box-shadow:0 1px 0 #ffffff66;text-shadow:0 1px 0 #ffffff70}.b5-g-rows>div:first-child{border-top:2px solid var(--line)}
.b5-g-rows>[aria-selected=true]{border-color:#6cc344!important;background:linear-gradient(90deg,#fff0 0,#ffffff80 24%,#fffffff2 50%,#ffffff80 76%,#fff0 100%)}
.b5-g-music{height:calc(var(--u)*92);padding:9px 8px;display:flex;flex-direction:column;gap:8px}.b5-g-music>div{flex:1;display:grid;grid-template-columns:repeat(6,1fr);gap:4px}
.b5-g-music .b5-g-button{padding:0;justify-content:center;border-radius:4px;box-shadow:0 0 0 1.5px #61655f,inset 0 0 0 1.5px #e6e9e4a0}.b5-g-music .b5-g-button svg{fill:#2c302a;margin:0}.b5-g-music [data-dim=true] svg{fill:#7d817a}.b5-g-music [data-on=true] svg{fill:#2f7d0c}
.b5-g-music p{height:calc(var(--u)*33);display:block;line-height:calc(var(--u)*32);padding:0 14px;border-radius:6px;font-size:23px;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:linear-gradient(180deg,#9a9d98,#b6b9b4);box-shadow:0 0 0 1.5px #61655f,inset 0 1px 3px #0005,0 1px 0 2.5px #ffffff57;text-shadow:0 1px 0 #ffffff60}
.b5-g-music p[aria-selected=true]{background:linear-gradient(180deg,#e6f3df,#fff);box-shadow:0 0 0 2px #56a62c,0 0 9px 3px #9be86ca8}
.b5-g-bar{position:relative;height:calc(var(--u)*77);display:flex;align-items:center;justify-content:center;gap:12px;overflow:hidden;cursor:pointer;background:linear-gradient(180deg,#fff,#eceeec 60%,#f8f9f8)}.b5-g-bar[data-playing=true]{overflow:visible}
.b5-g-bar img{position:absolute;inset:0;width:100%;height:100%;border-radius:8px}.b5-g-bar p{position:absolute;left:0;right:0;bottom:0;padding:16px 14px 5px;border-radius:0 0 8px 8px;display:grid;line-height:24px;color:#fff;text-shadow:0 1px 3px #000;background:linear-gradient(180deg,#0000,#000c 60%)}.b5-g-bar p small{font-size:18px;color:#c3f09c}.b5-g-bar p span{font-size:23px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.b5-g-bar[data-playing=true] p{top:0;align-content:end}
.b5-panel .b5-g-card .b5-g{width:27px;height:27px;font-size:21px;line-height:27px}
.b5-quick{display:flex;align-items:center;gap:20px;height:124px;padding:0 8px}.b5-quick div{display:grid;gap:3px;font-size:22px;line-height:28px}.b5-quick b{font-weight:400;font-size:42px;line-height:44px}

.b5[data-animate=false] *,.b5[data-animate=false]{transition:none!important;animation-duration:0s!important}
.b5[data-animate=false] .b5-ripples i{animation-duration:9s!important;animation-play-state:paused!important}
`;
};
