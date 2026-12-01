"""Glue between pure processing services and storage: run a tool, persist outputs, build the ToolResult."""
import io
import zipfile

from files import storage
from files.serializers import file_out
from tools.services.registry import TOOLS
from tools.services.validate import unique_name


def build_zip(outputs):
    buf = io.BytesIO()
    used = set()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for name, blob, _ in outputs:
            z.writestr(unique_name(name, used), blob)
    return buf.getvalue()


def execute(identity, tool_name, inputs, params):
    """inputs: [(name, bytes)] -> ToolResult dict (see docs/API.md)."""
    tool = TOOLS[tool_name]
    outputs, meta = tool.run(inputs, params)
    rows = []
    for name, blob, src in outputs:
        orig_name, orig_size = "", 0
        if src is not None:
            orig_name, orig_size = inputs[src][0], len(inputs[src][1])
        rows.append(storage.save_file(identity, blob, name, tool=tool_name, original_name=orig_name, original_size=orig_size))
    archive = None
    if len(outputs) > 1:
        zipped = build_zip(outputs)
        archive = storage.save_file(identity, zipped, f"onestack-{tool_name.replace('.', '-')}.zip", tool=tool_name, mime="application/zip")
    in_size = sum(len(d) for _, d in inputs)
    out_size = sum(len(b) for _, b, _ in outputs)
    return {
        "files": [file_out(r) for r in rows],
        "archive": file_out(archive) if archive else None,
        "original_size": in_size,
        "output_size": out_size,
        "savings_pct": round((1 - out_size / in_size) * 100, 1) if in_size else 0,
        "meta": meta,
        "persisted": bool(identity.is_authenticated),
    }
