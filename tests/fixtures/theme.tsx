// A tiny theme that uses every part of the host contract. The harness's own tests run on it,
// so a failure there means the preview host is wrong, not the real theme.
import * as React from 'react';
import { asset, getSettings, openDestination, playSound, Stage, ThemeRoot, updateSettings, type HomeProps, type PageProps } from 'themehub/native';

const w = window as any;
function Home({ home, theme, request }: HomeProps) {
  const [i, setI] = React.useState(0), [last, setLast] = React.useState(''), [text, setText] = React.useState('');
  const saved = (home.settings.frameData[theme.id] ?? {}) as { count?: number };
  React.useEffect(() => { w.__fixture = { mounts: (w.__fixture?.mounts ?? 0) + 1, cleaned: false }; return () => { w.__fixture.cleaned = !w.__fixture.disposed; }; }, []);
  return <ThemeRoot hints={{ a: 'Play', b: 'Back' }} onInput={p => {
    setLast(`${p.btn}${p.repeat ? '*' : ''}`);
    if (p.btn === 'right') { setI(n => Math.min(home.lib.games.length - 1, n + 1)); playSound('move'); return true; }
    if (p.btn === 'left') { setI(n => Math.max(0, n - 1)); return true; }
    if (p.btn === 'a' && home.lib.games[i]) { home.launch(home.lib.games[i]); return true; }
    if (p.btn === 'x') { updateSettings(s => ({ frameData: { ...s.frameData, [theme.id]: { count: ((getSettings().frameData[theme.id] as any)?.count ?? 0) + 1 } } })); return true; }
    if (p.btn === 'y') return openDestination({ place: 'library' });
    if (p.btn === 'menu') { request('friends').then(r => setText(`${r.items.length} friends`), e => setText(String(e))); return true; }
    if (p.btn === 'l1') return openDestination({ place: 'store' });
    return false;
  }}>
    <Stage background="#223"><h1 style={{ color: '#fff' }} data-game={home.lib.games[i]?.appid}>{home.lib.games[i]?.name ?? 'No games'}</h1>
      <p id="last">{last}</p><p id="count">{saved.count ?? 0}</p><p id="text">{text}</p><p id="busy">{String(home.busy)}</p><p id="asset">{asset('theme.json')}</p></Stage>
  </ThemeRoot>;
}
function Library({ home, onClose }: PageProps) {
  return <ThemeRoot onInput={p => { if (p.btn === 'b') { onClose(); return true; } return false; }}><h2 id="page" style={{ color: '#fff' }}>{home.lib.games.length} games</h2></ThemeRoot>;
}
export default { Home, pages: { library: Library }, dispose() { if (w.__fixture) w.__fixture.disposed = true; } };
