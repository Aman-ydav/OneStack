"""Tiny parameter parsing helpers that raise API-shaped validation errors."""
from accounts.errors import ApiError


def _bad(key, msg):
    return ApiError(msg, "validation_error", fields={key: [msg]})


def get_int(p, key, default=None, lo=None, hi=None, required=False):
    raw = p.get(key)
    if raw in (None, ""):
        if required:
            raise _bad(key, f"{key} is required")
        return default
    try:
        v = int(float(raw))
    except (TypeError, ValueError):
        raise _bad(key, f"{key} must be a number")
    if lo is not None and v < lo:
        raise _bad(key, f"{key} must be at least {lo}")
    if hi is not None and v > hi:
        raise _bad(key, f"{key} must be at most {hi}")
    return v


def get_bool(p, key, default=False):
    raw = p.get(key)
    if raw in (None, ""):
        return default
    return str(raw).lower() in ("1", "true", "yes", "on")


def get_choice(p, key, choices, default=None):
    raw = p.get(key)
    if raw in (None, ""):
        if default is None:
            raise _bad(key, f"{key} is required")
        return default
    raw = str(raw).lower()
    if raw not in choices:
        raise _bad(key, f"{key} must be one of: {', '.join(choices)}")
    return raw


def parse_pages(spec, total, key="pages"):
    """'1-3,5,7-9' -> [1,2,3,5,7,8,9] (1-based, validated against total)."""
    out = []
    for part in str(spec).replace(" ", "").split(","):
        if not part:
            continue
        try:
            if "-" in part:
                a, b = part.split("-", 1)
                a, b = int(a), int(b)
                if a > b:
                    raise ValueError
                rng = range(a, b + 1)
            else:
                rng = [int(part)]
        except ValueError:
            raise _bad(key, f"Invalid page range '{part}'")
        for n in rng:
            if n < 1 or n > total:
                raise _bad(key, f"Page {n} is outside 1-{total}")
            out.append(n)
    if not out:
        raise _bad(key, "Enter at least one page")
    return out
