from django.conf import settings


def file_url(row):
    if row.storage == "cloudinary" and row.kind == "image" and row.remote_url:
        return row.remote_url
    return f"{settings.PUBLIC_BASE_URL}/api/files/{row.id}/view/"


def file_out(row):
    return {
        "id": str(row.id),
        "name": row.name,
        "mime": row.mime,
        "kind": row.kind,
        "size": row.size,
        "url": file_url(row),
        "download_url": f"{settings.PUBLIC_BASE_URL}/api/files/{row.id}/download/",
        "tool": row.tool,
        "created_at": row.created_at.isoformat(),
        "expires_at": row.expires_at.isoformat() if row.expires_at else None,
        "original_name": row.original_name or None,
        "original_size": row.original_size or None,
    }
