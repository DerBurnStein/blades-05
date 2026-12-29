"""Installs a theme ZIP with ThemeHub's own Python code, offline, and reports what it did as JSON.

  python -I -B install.py <ThemeHub checkout> <work folder> <theme.zip> [<catalog.json> <catalog folder>]

Only the last step to the network is replaced: `build_opener` returns canned answers, so ThemeHub's
own URL, size, checksum, ZIP and manifest checks all run. Sockets are blocked as a second guard.
With a catalog, OWNER/REPOSITORY in it is replaced by this test's repository name.
"""
import hashlib
import io
import json
import os
from pathlib import Path
import socket
import sys
import time
import types
from urllib.error import HTTPError

hub, work, archive = (Path(p).resolve() for p in sys.argv[1:4])
catalog = Path(sys.argv[4]) if len(sys.argv) > 4 else None

def blocked(*_a, **_k):
    raise AssertionError("ThemeHub tried to reach the network")
socket.socket.connect = blocked
socket.create_connection = blocked

if sys.platform == "win32":
    # ThemeHub renames the folder it has just unpacked. Another program that looks at the new files
    # (a virus scan) makes Windows refuse that for a moment; SteamOS has no such lock. Same rename, tried again.
    rename = os.rename
    def patient(src, dst, **kw):
        for left in range(50, -1, -1):
            try:
                return rename(src, dst, **kw)
            except PermissionError:
                if not left:
                    raise
                time.sleep(0.1)
    os.rename = patient

warnings = []
sys.modules["decky"] = types.SimpleNamespace(
    DECKY_PLUGIN_DIR=str(hub), DECKY_PLUGIN_RUNTIME_DIR=str(work / "runtime"), DECKY_PLUGIN_SETTINGS_DIR=str(work / "settings"),
    logger=types.SimpleNamespace(warning=lambda *a: warnings.append(" ".join(map(str, a))), info=lambda *a: None, error=lambda *a: warnings.append(" ".join(map(str, a)))))
sys.path.insert(0, str(hub / "py_modules"))
import community_themes as community  # noqa: E402
import data_themes  # noqa: E402
from theme_updates import current_version  # noqa: E402

REPO, COMMIT = "preview-tester/blades-05", "b" * 40
API = f"https://api.github.com/repos/{REPO}"
RELEASE = f"https://github.com/{REPO}/releases/download/v1.0.0/"
data = archive.read_bytes()
answers = {
    API: {"default_branch": "main", "name": "blades-05", "description": "test repository"},
    f"{API}/commits/main": {"sha": COMMIT},
}
if catalog:
    text = catalog.read_text(encoding="utf-8").replace("OWNER/REPOSITORY", REPO)
    answers[f"https://raw.githubusercontent.com/{REPO}/{COMMIT}/themehub-catalog.json"] = json.loads(text)
    for theme in json.loads(text)["themes"]:
        answers[theme["url"]] = (Path(sys.argv[5]) / theme["url"].rsplit("/", 1)[1]).read_bytes()
else:
    answers[RELEASE + archive.name] = data
    answers[f"{API}/releases/latest"] = {"tag_name": "v1.0.0", "assets": [{
        "id": 1, "name": archive.name, "size": len(data), "updated_at": "2026-01-01T00:00:00Z",
        "browser_download_url": RELEASE + archive.name, "digest": "sha256:" + hashlib.sha256(data).hexdigest()}]}

class Offline:
    def open(self, request, **_):
        body = answers.get(request.full_url)
        if body is None:
            raise HTTPError(request.full_url, 404, "Not found", {}, None)
        return io.BytesIO(body if isinstance(body, bytes) else json.dumps(body).encode())
community.build_opener = lambda *_a: Offline()

# A plain local import must not be able to switch native code on.
local = data_themes.import_file(str(archive))
sideloaded = [t for t in data_themes.list_themes() if t["source"] == "user"]
(Path(data_themes.user_root()) / archive.name).unlink(missing_ok=True)

community.source_action(f"https://github.com/{REPO}", "add")
offered = community.listing()["sources"][0]
installed = {}
for package in offered["themes"]:
    result = community.package_action(REPO, package["id"], "install")
    theme_id = result["themeId"]
    folder = Path(data_themes.user_root()) / ".community" / "current" / theme_id.removeprefix("community-")
    files = {}
    for path in sorted(p for p in folder.rglob("*") if p.is_file()):
        rel = path.relative_to(folder).as_posix()
        served = data_themes.resolve(theme_id, rel)
        files[rel] = {"sha256": hashlib.sha256(path.read_bytes()).hexdigest(), "served": bool(served) and Path(served) == path.resolve()}
    installed[package["id"]] = {"result": result, "folder": str(folder), "files": files}

listed = {t["id"]: t for t in data_themes.list_themes()}
print(json.dumps({
    "themeHub": current_version(), "repo": REPO, "offered": offered, "installed": installed, "listed": listed,
    "after": community.listing()["sources"][0], "progress": community.progress(), "warnings": warnings,
    "local": local, "sideloaded": sideloaded,
}))
