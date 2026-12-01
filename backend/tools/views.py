from django.conf import settings
from rest_framework.decorators import api_view
from rest_framework.response import Response

from accounts.errors import ApiError
from accounts.scoping import owned_q, owner_fields
from files.storage import safe_name
from tools.models import Job
from tools.pipeline import execute
from tools.services import docs
from tools.services.registry import TOOLS, URL_PATHS
from tools.services.validate import read_upload
from tools.tasks import job_dir, process_job


def _collect(request, tool):
    ups = request.FILES.getlist("files") or request.FILES.getlist("file")
    if len(ups) < tool.min_files:
        need = "at least %d files" % tool.min_files if tool.min_files > 1 else "a file"
        raise ApiError(f"Add {need}", "validation_error", fields={"files": ["Required."]})
    if len(ups) > tool.max_files:
        raise ApiError(f"Too many files (max {tool.max_files})", "validation_error", fields={"files": ["Too many files."]})
    return [read_upload(u, tool.allowed) for u in ups]  # (name, bytes, kind)


def _make_view(tool_name):
    tool = TOOLS[tool_name]

    @api_view(["POST"])
    def view(request):
        triples = _collect(request, tool)
        inputs = [(n, d) for n, d, _ in triples]
        params = tool.clean(request.data)
        if tool.check:
            tool.check([k for _, _, k in triples], params)
        if str(request.data.get("async", "")).lower() in ("1", "true", "yes", "on"):
            return _enqueue(request, tool_name, inputs, params)
        return Response(execute(request.user, tool_name, inputs, params))

    view.__name__ = "tool_" + tool_name.replace(".", "_")
    return view


def _enqueue(request, tool_name, inputs, params):
    job = Job.objects.create(tool=tool_name, params=params, **owner_fields(request.user))
    d = job_dir(job.id)
    d.mkdir(parents=True, exist_ok=True)
    saved = []
    for i, (name, data) in enumerate(inputs):
        path = d / f"{i}_{safe_name(name)}"
        path.write_bytes(data)
        saved.append({"name": name, "path": str(path)})
    job.inputs = saved
    job.save(update_fields=["inputs"])
    process_job.delay(str(job.id))
    return Response({"job_id": str(job.id), "status": Job.PENDING}, status=202)


VIEWS = {path: _make_view(name) for path, name in URL_PATHS.items()}


@api_view(["GET"])
def docs_formats(request):
    return Response(docs.FORMATS)


@api_view(["GET"])
def job_status(request, pk):
    try:
        job = Job.objects.get(owned_q(request.user), pk=pk)
    except (Job.DoesNotExist, ValueError):
        raise ApiError("Job not found", "not_found", 404)
    return Response({
        "id": str(job.id), "tool": job.tool, "status": job.status, "progress": job.progress,
        "result": job.result if job.status == Job.DONE else None,
        "error": job.error or None, "created_at": job.created_at.isoformat(),
    })
