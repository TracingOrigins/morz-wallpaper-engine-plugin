#!/usr/bin/env python3
"""图片压缩：按最长边缩放并以 JPEG 质量重新编码，供 deploy.py 注入内置壁纸使用。

参数与宿主原生压缩接口 ctx.images.compress 保持一致：
  max_edge = 2560, quality = 0.82
GIF 保留动画不压缩；压缩后若体积反而变大则回退原图。
依赖 Pillow（pip install Pillow）。
"""
import io
from PIL import Image

MAX_EDGE = 2560
QUALITY = 0.82
# JPEG 质量 0.82 对应 Pillow 的 quality=82（Pillow 用 1-95 整数）
_PILLOW_QUALITY = round(QUALITY * 100)


def compress_bytes(data: bytes, filename: str) -> tuple[bytes, str]:
    """返回 (压缩后字节, mime)。GIF 或负优化时返回原图。"""
    lower = filename.lower()
    if lower.endswith(".gif"):
        return data, "image/gif"

    try:
        image = Image.open(io.BytesIO(data))
        image.load()

        width, height = image.size
        scale = min(1.0, MAX_EDGE / max(width, height))
        if scale < 1.0:
            image = image.resize(
                (max(1, round(width * scale)), max(1, round(height * scale))),
                Image.LANCZOS,
            )

        # 统一转 JPEG（与 SDK 输出一致）；带透明通道的 PNG 需铺白底
        if image.mode in ("RGBA", "LA") or "transparency" in image.info:
            background = Image.new("RGB", image.size, (255, 255, 255))
            background.paste(image, mask=image.convert("RGBA").split()[-1])
            image = background
        else:
            image = image.convert("RGB")

        buffer = io.BytesIO()
        image.save(buffer, format="JPEG", quality=_PILLOW_QUALITY, optimize=True)
        out = buffer.getvalue()
        if len(out) < len(data):
            return out, "image/jpeg"
        return data, _original_mime(lower)
    except Exception:
        # 解码失败等：回退原图，不阻断部署
        return data, _original_mime(lower)


def _original_mime(lower_name: str) -> str:
    if lower_name.endswith(".png"):
        return "image/png"
    if lower_name.endswith(".webp"):
        return "image/webp"
    if lower_name.endswith(".bmp"):
        return "image/bmp"
    if lower_name.endswith(".avif"):
        return "image/avif"
    return "image/jpeg"
