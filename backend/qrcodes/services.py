"""QR generation with the `qrcode` library: content builders + PNG/SVG rendering."""
import base64
import io
import re
from urllib.parse import quote

import qrcode
from PIL import Image
from qrcode.constants import ERROR_CORRECT_H, ERROR_CORRECT_L, ERROR_CORRECT_M, ERROR_CORRECT_Q
from qrcode.image.styledpil import StyledPilImage
from qrcode.image.styles.moduledrawers.pil import CircleModuleDrawer, RoundedModuleDrawer, SquareModuleDrawer

from accounts.errors import ApiError
from links.services import validate_target

HEX = re.compile(r"^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$")
EC = {"L": ERROR_CORRECT_L, "M": ERROR_CORRECT_M, "Q": ERROR_CORRECT_Q, "H": ERROR_CORRECT_H}
DRAWERS = {"square": SquareModuleDrawer, "rounded": RoundedModuleDrawer, "dots": CircleModuleDrawer}
KINDS = ("url", "text", "email", "phone", "sms", "wifi", "vcard")
MAX_CONTENT = 2000


def _req(data, key, label=None):
    v = str(data.get(key) or "").strip()
    if not v:
        raise ApiError(f"{label or key} is required", "validation_error", fields={key: ["This field is required."]})
    return v


def _wifi_esc(s):
    return re.sub(r'([\\;,:"])', r"\\\1", s)


def build_content(kind, data):
    data = data if isinstance(data, dict) else {}
    if kind == "url":
        return validate_target(_req(data, "url", "URL")), "URL"
    if kind == "text":
        return _req(data, "text", "Text"), "Text"
    if kind == "email":
        to = _req(data, "to", "Email address")
        if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", to):
            raise ApiError("Enter a valid email address", "validation_error", fields={"to": ["Invalid email."]})
        params = [f"{k}={quote(str(data[k]))}" for k in ("subject", "body") if data.get(k)]
        return f"mailto:{to}" + ("?" + "&".join(params) if params else ""), "Email"
    if kind == "phone":
        num = re.sub(r"[^\d+]", "", _req(data, "number", "Phone number"))
        if len(num) < 5:
            raise ApiError("Enter a valid phone number", "validation_error", fields={"number": ["Invalid number."]})
        return f"tel:{num}", "Phone"
    if kind == "sms":
        num = re.sub(r"[^\d+]", "", _req(data, "number", "Phone number"))
        return f"SMSTO:{num}:{data.get('message', '')}", "SMS"
    if kind == "wifi":
        ssid = _req(data, "ssid", "Network name")
        sec = data.get("security", "WPA")
        if sec not in ("WPA", "WEP", "nopass"):
            raise ApiError("Invalid security type", "validation_error", fields={"security": ["Invalid."]})
        pw = "" if sec == "nopass" else _wifi_esc(str(data.get("password") or ""))
        hidden = "H:true;" if str(data.get("hidden", "")).lower() in ("1", "true") else ""
        return f"WIFI:T:{sec};S:{_wifi_esc(ssid)};" + (f"P:{pw};" if pw else "") + hidden + ";", "Wi-Fi"
    if kind == "vcard":
        name = _req(data, "name", "Name")
        lines = ["BEGIN:VCARD", "VERSION:3.0", f"FN:{name}", f"N:{name};;;;"]
        for key, tag in (("org", "ORG"), ("title", "TITLE"), ("phone", "TEL"), ("email", "EMAIL"), ("url", "URL")):
            if data.get(key):
                lines.append(f"{tag}:{str(data[key]).strip()}")
        if data.get("address"):
            lines.append(f"ADR:;;{str(data['address']).strip()};;;;")
        lines.append("END:VCARD")
        return "\n".join(lines), "Contact"
    raise ApiError("Unsupported QR type", "validation_error", fields={"kind": [f"Use one of: {', '.join(KINDS)}"]})


def normalize_style(style):
    style = style if isinstance(style, dict) else {}
    out = {
        "fg": style.get("fg") or "#0a0a0a",
        "bg": style.get("bg") or "#ffffff",
        "size": style.get("size") or 512,
        "margin": 2 if style.get("margin") is None else style.get("margin"),
        "error_correction": style.get("error_correction") or "M",
        "shape": style.get("shape") or "square",
    }
    if not HEX.match(out["fg"]):
        raise ApiError("Foreground must be a hex color", "validation_error", fields={"fg": ["Invalid color."]})
    if out["bg"] != "transparent" and not HEX.match(out["bg"]):
        raise ApiError("Background must be a hex color", "validation_error", fields={"bg": ["Invalid color."]})
    try:
        out["size"] = max(128, min(2048, int(out["size"])))
        out["margin"] = max(0, min(8, int(out["margin"])))
    except (TypeError, ValueError):
        raise ApiError("Invalid size or margin", "validation_error")
    if out["error_correction"] not in EC:
        raise ApiError("Invalid error correction", "validation_error", fields={"error_correction": ["Use L, M, Q or H."]})
    if out["shape"] not in DRAWERS:
        raise ApiError("Invalid shape", "validation_error", fields={"shape": ["Use square, rounded or dots."]})
    return out


def _qr(content, style):
    if len(content) > MAX_CONTENT:
        raise ApiError("Content is too long for a QR code", "validation_error")
    q = qrcode.QRCode(error_correction=EC[style["error_correction"]], box_size=10, border=style["margin"])
    q.add_data(content)
    try:
        q.make(fit=True)
    except Exception:
        raise ApiError("Content is too long for a QR code", "validation_error")
    return q


def _rgb(hexcolor):
    h = hexcolor.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def render_png(content, style):
    q = _qr(content, style)
    mask_img = q.make_image(image_factory=StyledPilImage, module_drawer=DRAWERS[style["shape"]]()).convert("L")
    # dark pixels = modules. Compose fg over bg (or transparent) through the mask.
    size = style["size"]
    mask_img = mask_img.resize((size, size), Image.NEAREST if style["shape"] == "square" else Image.LANCZOS)
    inv = mask_img.point(lambda v: 255 - v)
    bg = (0, 0, 0, 0) if style["bg"] == "transparent" else _rgb(style["bg"]) + (255,)
    canvas = Image.new("RGBA", (size, size), bg)
    canvas.paste(Image.new("RGBA", (size, size), _rgb(style["fg"]) + (255,)), (0, 0), inv)
    buf = io.BytesIO()
    canvas.save(buf, "PNG", optimize=True)
    return buf.getvalue()


def render_svg(content, style):
    q = _qr(content, style)
    matrix = q.get_matrix()  # includes the quiet-zone border
    n = len(matrix)
    shape = style["shape"]
    parts = []
    finder = set()
    if shape != "square":
        b = style["margin"]
        for (ox, oy) in ((b, b), (n - b - 7, b), (b, n - b - 7)):
            for dy in range(7):
                for dx in range(7):
                    finder.add((ox + dx, oy + dy))
    for y, row in enumerate(matrix):
        for x, on in enumerate(row):
            if not on:
                continue
            if shape == "dots" and (x, y) not in finder:
                parts.append(f'<circle cx="{x + .5}" cy="{y + .5}" r=".5"/>')
            elif shape == "rounded" and (x, y) not in finder:
                parts.append(f'<rect x="{x}" y="{y}" width="1" height="1" rx=".32"/>')
            else:
                parts.append(f'<rect x="{x}" y="{y}" width="1.02" height="1.02"/>')
    bg = "" if style["bg"] == "transparent" else f'<rect width="{n}" height="{n}" fill="{style["bg"]}"/>'
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n} {n}" width="{style["size"]}" height="{style["size"]}" '
        f'shape-rendering="geometricPrecision">{bg}<g fill="{style["fg"]}">{"".join(parts)}</g></svg>'
    )


def data_url(png):
    return "data:image/png;base64," + base64.b64encode(png).decode()
