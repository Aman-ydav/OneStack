from files.serializers import file_url
from qrcodes import services


def qr_payload(kind, label, content, style, saved=None):
    png = services.render_png(content, style)
    return {
        "id": str(saved.id) if saved else None,
        "kind": kind,
        "label": label,
        "content": content,
        "style": style,
        "png_url": file_url(saved.png_file) if saved and saved.png_file else None,
        "image_data_url": services.data_url(png),
        "svg": services.render_svg(content, style),
        "created_at": saved.created_at.isoformat() if saved else None,
        "persisted": saved is not None,
    }


def qr_out(row):
    return qr_payload(row.kind, row.label, row.content, services.normalize_style(row.style), saved=row)
