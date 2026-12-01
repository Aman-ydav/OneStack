"""Image convert / resize / compress, all with Pillow."""
import io
from pathlib import Path

from PIL import Image, ImageOps, UnidentifiedImageError

from accounts.errors import ApiError
from tools.services.params import get_bool, get_choice, get_int
from tools.services.validate import unique_name

Image.MAX_IMAGE_PIXELS = 120_000_000

FORMATS = {"png": "PNG", "jpg": "JPEG", "jpeg": "JPEG", "webp": "WEBP", "bmp": "BMP", "tiff": "TIFF", "gif": "GIF"}
EXT_OUT = {"jpeg": "jpg"}
PIL_TO_EXT = {"PNG": "png", "JPEG": "jpg", "WEBP": "webp", "BMP": "bmp", "TIFF": "tiff", "GIF": "gif", "MPO": "jpg"}


def open_image(name, data):
    try:
        img = Image.open(io.BytesIO(data))
        fmt = img.format
        img.load()
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError, SyntaxError):
        raise ApiError(f"{name} is not a readable image", "unprocessable", 422)
    try:
        img = ImageOps.exif_transpose(img)
    except Exception:
        pass
    return img, PIL_TO_EXT.get(fmt, "png")


def has_alpha(img):
    return img.mode in ("RGBA", "LA", "PA") or (img.mode == "P" and "transparency" in img.info)


def _flatten(img):
    """Composite transparency on white and return RGB."""
    if has_alpha(img):
        rgba = img.convert("RGBA")
        bg = Image.new("RGB", rgba.size, (255, 255, 255))
        bg.paste(rgba, mask=rgba.split()[3])
        return bg
    return img.convert("RGB")


def encode(img, ext, quality=90):
    """Encode a PIL image into the given extension; returns bytes."""
    ext = EXT_OUT.get(ext, ext)
    buf = io.BytesIO()
    if ext == "jpg":
        _flatten(img).save(buf, "JPEG", quality=quality, optimize=True, progressive=True)
    elif ext == "webp":
        im = img if img.mode in ("RGB", "RGBA") else img.convert("RGBA" if has_alpha(img) else "RGB")
        im.save(buf, "WEBP", quality=quality, method=6)
    elif ext == "png":
        im = img if img.mode in ("RGB", "RGBA", "L", "LA", "P") else img.convert("RGBA" if has_alpha(img) else "RGB")
        im.save(buf, "PNG", optimize=True)
    elif ext == "bmp":
        _flatten(img).save(buf, "BMP")
    elif ext == "tiff":
        im = img if img.mode in ("RGB", "RGBA", "L") else img.convert("RGBA" if has_alpha(img) else "RGB")
        im.save(buf, "TIFF", compression="tiff_lzw")
    elif ext == "gif":
        im = img.convert("RGBA") if has_alpha(img) else img.convert("RGB")
        im.convert("P", palette=Image.ADAPTIVE, colors=256).save(buf, "GIF", optimize=True)
    else:
        raise ApiError("Unsupported output format", "validation_error")
    return buf.getvalue()


def _out_name(name, ext, used, suffix=""):
    return unique_name(f"{Path(name).stem}{suffix}.{EXT_OUT.get(ext, ext)}", used)


# ---------------- convert
def clean_convert(p):
    return {"format": get_choice(p, "format", list(FORMATS))}


def convert(inputs, p):
    ext = EXT_OUT.get(p["format"], p["format"])
    used, outs = set(), []
    for i, (name, data) in enumerate(inputs):
        img, _ = open_image(name, data)
        outs.append((_out_name(name, ext, used), encode(img, ext, 92), i))
    return outs, {"format": ext}


# ---------------- resize
def clean_resize(p):
    mode = get_choice(p, "mode", ("pixels", "percent"), "pixels")
    out = {
        "mode": mode,
        "keep_aspect": get_bool(p, "keep_aspect", True),
        "format": get_choice(p, "format", list(FORMATS), "keep") if p.get("format") not in (None, "", "keep") else None,
    }
    if mode == "percent":
        out["percent"] = get_int(p, "percent", lo=1, hi=500, required=True)
    else:
        out["width"] = get_int(p, "width", lo=1, hi=20000)
        out["height"] = get_int(p, "height", lo=1, hi=20000)
        if not out["width"] and not out["height"]:
            raise ApiError("Enter a width or height", "validation_error", fields={"width": ["Enter a width or height."]})
    return out


def _target_size(ow, oh, p):
    if p["mode"] == "percent":
        f = p["percent"] / 100
        return max(1, round(ow * f)), max(1, round(oh * f))
    w, h = p.get("width"), p.get("height")
    if not p["keep_aspect"]:
        return w or ow, h or oh
    if w and h:
        f = min(w / ow, h / oh)
    else:
        f = (w / ow) if w else (h / oh)
    return max(1, round(ow * f)), max(1, round(oh * f))


def resize(inputs, p):
    used, outs, first = set(), [], None
    for i, (name, data) in enumerate(inputs):
        img, src_ext = open_image(name, data)
        w, h = _target_size(*img.size, p)
        if w * h > Image.MAX_IMAGE_PIXELS:
            raise ApiError("Requested size is too large", "validation_error")
        img = img.resize((w, h), Image.LANCZOS)
        ext = EXT_OUT.get(p["format"] or src_ext, p["format"] or src_ext)
        outs.append((_out_name(name, ext, used, f"_{w}x{h}"), encode(img, ext, 92), i))
        first = first or (w, h)
    return outs, {"width": first[0], "height": first[1]}


# ---------------- compress
def clean_compress(p):
    fmt = (p.get("format") or "keep").lower()
    if fmt not in ("keep", "jpg", "jpeg", "webp", "png"):
        raise ApiError("format must be one of: keep, jpg, webp, png", "validation_error", fields={"format": ["Invalid."]})
    return {
        "quality": get_int(p, "quality", 75, 1, 100),
        "target_kb": get_int(p, "target_kb", None, 1, 200000),
        "format": fmt,
        "max_width": get_int(p, "max_width", None, 16, 20000),
    }


def _png_lossy(img, quality):
    colors = 256 if quality >= 60 else 128 if quality >= 35 else 64
    rgba = img.convert("RGBA") if has_alpha(img) else img.convert("RGB")
    method = Image.Quantize.FASTOCTREE if rgba.mode == "RGBA" else Image.Quantize.MEDIANCUT
    return rgba.quantize(colors=colors, method=method)


def _encode_q(img, ext, quality):
    if ext == "png":
        return encode(_png_lossy(img, quality) if quality < 95 else img, "png")
    return encode(img, ext, quality)


def compress(inputs, p):
    used, outs = set(), []
    qualities, met = [], True
    for i, (name, data) in enumerate(inputs):
        img, src_ext = open_image(name, data)
        ext = src_ext if p["format"] == "keep" else EXT_OUT.get(p["format"], p["format"])
        if ext in ("bmp", "tiff", "gif") and p["format"] == "keep":
            ext = "png" if has_alpha(img) else "jpg"  # these formats compress poorly; pick a web format
        if p["max_width"] and img.width > p["max_width"]:
            h = max(1, round(img.height * p["max_width"] / img.width))
            img = img.resize((p["max_width"], h), Image.LANCZOS)
        target = p["target_kb"] * 1024 if p["target_kb"] else None
        lossless_only = ext == "png"
        used_q = p["quality"]
        if target is None:
            blob = _encode_q(img, ext, used_q)
        else:
            blob, used_q = _fit_target(img, ext, target, lossless_only)
            met = met and len(blob) <= target
        if target is None and ext == src_ext and len(blob) >= len(data):
            blob, used_q = data, 100  # already optimal: never return a bigger file
        qualities.append(used_q)
        outs.append((_out_name(name, ext, used, "_compressed"), blob, i))
    return outs, {"quality_used": qualities[0], "target_kb": p["target_kb"], "target_met": met}


def _fit_target(img, ext, target, lossless_only):
    """Search quality first (lossy formats), then shrink dimensions until under target."""
    cur = img
    for _ in range(14):
        lo, hi, best = 5, 95, None
        if lossless_only:
            for q in (90, 60, 30):
                b = _encode_q(cur, ext, q)
                if len(b) <= target:
                    return b, q
                best = (b, q)
        else:
            while lo <= hi:
                mid = (lo + hi) // 2
                b = _encode_q(cur, ext, mid)
                if len(b) <= target:
                    best, lo = (b, mid), mid + 1
                else:
                    hi = mid - 1
            if best:
                return best
            best = (_encode_q(cur, ext, 5), 5)
        if min(cur.size) <= 64:
            return best
        cur = cur.resize((max(64, int(cur.width * 0.85)), max(64, int(cur.height * 0.85))), Image.LANCZOS)
    return best
