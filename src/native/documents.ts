// Every document Steam draws its interface in. The two side menus can be part of the main window or
// windows of their own, so all of them are visited.
const g = globalThis as any;

export function steamDocuments(): Set<Document> {
  const out = new Set<Document>();
  const add = (find: () => Iterable<any>) => { try { for (const d of find()) try { if (d?.head && d.defaultView && !d.defaultView.closed) out.add(d); } catch { /* closed meanwhile */ } } catch { /* not in this client */ } };
  add(() => Array.from(g.SteamUIStore?.WindowStore?.SteamUIWindows ?? [], (w: any) => w?.BrowserWindow?.document));
  add(() => [g.SteamUIStore?.WindowStore?.GamepadUIMainWindowInstance?.BrowserWindow?.document]);
  add(() => Array.from(g.g_PopupManager?.GetPopups?.() ?? [], (p: any) => p?.window?.document ?? p?.m_popup?.document));
  add(function* () {
    // The only way to the menus when they are windows of their own.
    const nav = g.GamepadNavTree?.m_context?.m_controller ?? g.FocusNavController;
    for (const c of new Set<any>([...(nav?.m_rgAllContexts ?? []), nav?.m_ActiveContext, nav?.m_LastActiveContext]))
      for (const t of c?.m_rgGamepadNavigationTrees ?? []) yield (t?.Root?.Element ?? t?.m_Root?.m_element)?.ownerDocument;
  });
  return out;
}
