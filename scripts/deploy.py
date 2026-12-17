#!/usr/bin/env python3
"""把插件文件部署到 Morz 插件目录：先把 assets/ 图片压缩后注入项目 main.js，再复制。"""
import base64
import json
import re
import shutil
import sys
from pathlib import Path

from compress import compress_bytes

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parent.parent
IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp", ".avif"}
IMAGE_LINE = re.compile(r"(const BUILTIN_IMAGES = /\* __BUILTIN_IMAGES__ \*/ ).*$", re.MULTILINE)


def plugins_path():
    env = ROOT / ".env"
    if not env.exists():
        return ""
    for line in env.read_text(encoding="utf-8").splitlines():
        if line.strip().startswith("MORZ_PLUGINS_PATH="):
            return line.split("=", 1)[1].strip().strip('"\'')
    return ""


def build_images():
    result = {}
    assets = ROOT / "assets"
    for mode in ("light", "dark"):
        folder = assets / mode
        items = []
        if folder.is_dir():
            for path in sorted(folder.iterdir()):
                if not path.is_file() or path.suffix.lower() not in IMAGE_EXT:
                    continue
                out, mime = compress_bytes(path.read_bytes(), path.name)
                data = base64.b64encode(out).decode("ascii")
                items.append({
                    "name": path.name,
                    "data": "data:" + mime + ";base64," + data,
                })
        result[mode] = items
    return result


def main():
    base = plugins_path()
    if not base:
        print("错误：请在 .env 中设置 MORZ_PLUGINS_PATH")
        return 1

    plugin_id = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))["id"]
    target = (ROOT / base / plugin_id).resolve()
    target.mkdir(parents=True, exist_ok=True)

    for name in ("manifest.json", "styles.css"):
        shutil.copy2(ROOT / name, target / name)

    source = (ROOT / "main.js").read_text(encoding="utf-8")
    if not IMAGE_LINE.search(source):
        print("错误：main.js 缺少内置壁纸注入标记 const BUILTIN_IMAGES = /* __BUILTIN_IMAGES__ */")
        return 1
    built = build_images()
    images = json.dumps(built, ensure_ascii=False, separators=(",", ":"))
    injected = IMAGE_LINE.sub(lambda m: m.group(1) + images, source, count=1)
    (ROOT / "main.js").write_text(injected, encoding="utf-8")
    shutil.copy2(ROOT / "main.js", target / "main.js")

    total = sum(len(v) for v in built.values())
    print(f"部署完成：{target}")
    print(f"内置壁纸：{total} 张")
    return 0


if __name__ == "__main__":
    sys.exit(main())
