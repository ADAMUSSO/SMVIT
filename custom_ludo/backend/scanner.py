"""Odkaz do publikovaného App Clipu; QR naďalej smeruje na mobilný web."""

from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

import numpy as np


def validate_pointcloud(data: bytes) -> int:
    """Úzky PLY kontrakt SDK: binárne body v metroch, normály a voliteľné RGB.

    Overuje formát a konečné súradnice, nie úplnosť či kvalitu skenu tváre.
    Neprijíma všeobecné PLY siete ani ľubovoľné zoznamové properties.
    """
    end = data.find(b"end_header\n", 0, 4096)
    if end < 0:
        raise ValueError("Chýba platná PLY hlavička.")
    try:
        lines = data[:end].decode("ascii").splitlines()
    except UnicodeDecodeError:
        raise ValueError("Neplatná PLY hlavička.") from None
    lines = [line for line in lines if not line.startswith("comment ")]
    properties = [f"property float {name}" for name in ("x", "y", "z", "nx", "ny", "nz")]
    colors = [f"property uchar {name}" for name in ("red", "green", "blue")]
    if (len(lines) < 3 or lines[:2] != ["ply", "format binary_little_endian 1.0"]
            or not lines[2].startswith("element vertex ")
            or lines[3:] not in (properties, properties + colors)):
        raise ValueError("Očakávame binárne PLY body s normálami zo skenera.")
    try:
        count = int(lines[2].removeprefix("element vertex "))
    except ValueError:
        raise ValueError("Neplatný počet bodov.") from None
    if not 100 <= count <= 350_000:
        raise ValueError("Sken musí obsahovať 100 až 350 000 bodov.")
    dtype = [(name, "<f4") for name in ("x", "y", "z", "nx", "ny", "nz")]
    if lines[3:] == properties + colors:
        dtype += [(name, "u1") for name in ("red", "green", "blue")]
    offset = end + len(b"end_header\n")
    if len(data) - offset != count * np.dtype(dtype).itemsize:
        raise ValueError("Veľkosť PLY dát nesedí s hlavičkou.")
    points = np.frombuffer(data, dtype=dtype, count=count, offset=offset)
    for name in ("x", "y", "z", "nx", "ny", "nz"):
        if not np.isfinite(points[name]).all():
            raise ValueError("Sken obsahuje neplatné súradnice alebo normály.")
    if any(np.abs(points[name]).max() > 10 for name in ("x", "y", "z")):
        raise ValueError("Očakávame súradnice v metroch v okolí kamery.")
    if max(float(np.ptp(points[name])) for name in ("x", "y", "z")) < 1e-6:
        raise ValueError("Sken nemá priestorový rozsah.")
    return count


def validate_app_clip_url(value: str) -> str:
    value = value.strip()
    if not value:
        return ""
    try:
        parts = urlsplit(value)
        valid = (parts.scheme == "https" and parts.hostname and not parts.username
                 and not parts.password and not parts.fragment)
        _ = parts.port  # overí aj neplatný port
    except ValueError:
        valid = False
    if not valid:
        raise ValueError("APP_CLIP_INVOCATION_URL musí byť HTTPS odkaz bez prihlasovacích údajov a fragmentu.")
    return value


def scanner_handoff(invocation_url: str, token: str, base_url: str) -> dict:
    if not invocation_url:
        return {"available": False, "url": None}
    parts = urlsplit(invocation_url)
    reserved = {"token", "apiBaseUrl", "returnUrl"}
    query = [(k, v) for k, v in parse_qsl(parts.query, keep_blank_values=True) if k not in reserved]
    query.extend([
        ("token", token),
        ("apiBaseUrl", f"{base_url}/api"),
        ("returnUrl", f"{base_url}/sken.html?{urlencode({'token': token})}"),
    ])
    return {"available": True, "url": urlunsplit(parts._replace(query=urlencode(query)))}
