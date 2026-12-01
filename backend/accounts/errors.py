from rest_framework.exceptions import APIException, AuthenticationFailed, NotAuthenticated, ValidationError
from rest_framework.response import Response
from rest_framework.views import exception_handler as drf_handler


class ApiError(APIException):
    def __init__(self, message, code="bad_request", status_code=400, fields=None):
        super().__init__(message, code)
        self.status_code = status_code
        self.message = message
        self.error_code = code
        self.fields = fields


def exception_handler(exc, context):
    if isinstance(exc, ApiError):
        body = {"error": exc.message, "code": exc.error_code}
        if exc.fields:
            body["fields"] = exc.fields
        return Response(body, status=exc.status_code)
    if isinstance(exc, NotAuthenticated):
        return Response({"error": "Sign in required", "code": "auth_required"}, status=401)
    if isinstance(exc, AuthenticationFailed):
        return Response({"error": str(exc.detail), "code": "invalid_token"}, status=401)
    if isinstance(exc, ValidationError):
        fields = exc.detail if isinstance(exc.detail, dict) else {"non_field_errors": exc.detail}
        flat = {k: [str(x) for x in (v if isinstance(v, list) else [v])] for k, v in fields.items()}
        first = next(iter(flat.values()))[0] if flat else "Invalid input"
        return Response({"error": first, "code": "validation_error", "fields": flat}, status=400)
    resp = drf_handler(exc, context)
    if resp is not None:
        detail = resp.data.get("detail", "Request failed") if isinstance(resp.data, dict) else "Request failed"
        resp.data = {"error": str(detail), "code": "error"}
        return resp
    # Anything unexpected: log it with a stack trace and answer in JSON, never an HTML 500 page.
    import logging

    view = context.get("view")
    logging.getLogger("onestack.api").exception("Unhandled error in %s", view.__class__.__name__ if view else "view")
    return Response({"error": "Something went wrong on our side. Please try again.", "code": "server_error"}, status=500)
