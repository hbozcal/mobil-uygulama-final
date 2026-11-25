# -*- coding: utf-8 -*-
"""Figma dosyasını oku + HCI entegrasyon yorumu bırak (.env token)."""
from __future__ import annotations

import json
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ENV = ROOT / ".env"


def load_env():
    data = {}
    for line in ENV.read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.strip().startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        data[k.strip()] = v.strip()
    return data


def api(method: str, path: str, token: str, body: dict | None = None):
    req = urllib.request.Request(
        "https://api.figma.com/v1" + path,
        data=None if body is None else json.dumps(body).encode("utf-8"),
        headers={"X-Figma-Token": token, "Content-Type": "application/json"},
        method=method,
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        err = e.read().decode("utf-8", errors="replace")
        raise SystemExit(f"HTTP {e.code}: {err}") from e


def main():
    env = load_env()
    token = env["FIGMA_ACCESS_TOKEN"]
    key = env["FIGMA_FILE_KEY"]
    me = api("GET", "/me", token)
    print(f"ME {me.get('handle')} <{me.get('email')}>")
    file = api("GET", f"/files/{key}?depth=2", token)
    print(f"FILE {file['name']} modified={file['lastModified']}")
    page = file["document"]["children"][0]
    kids = page.get("children") or []
    print(f"PAGE {page['name']} children={len(kids)}")
    for n in kids[:25]:
        print(f"  {n['type']} | {n.get('name')} | {n['id']}")

    msg = (
        "KomşuKapısı HCI entegrasyon hazır.\n"
        "Plugins → Development → Import plugin from manifest…\n"
        "→ design/figma-plugin/manifest.json → Run\n"
        "6 premium ekran + Prototype gelir.\n"
        "Shneiderman: tutarlılık, geri bildirim, hata önleme, 3 sekme, numara gizli."
    )
    comment = api(
        "POST",
        f"/files/{key}/comments",
        token,
        {"message": msg, "client_meta": {"x": 40, "y": 40}},
    )
    print("COMMENT_OK", comment.get("id"))


if __name__ == "__main__":
    main()
