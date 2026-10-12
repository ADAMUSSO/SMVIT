"""Stiahne výškové dáta (AWS Terrarium tiles) a cesty/rieky (OpenStreetMap Overpass)
pre výrezy máp v rohoch dosky a uloží ich do web/data/terrain.json."""
import io, json, math, os, time, urllib.request, urllib.parse
from PIL import Image

Z = 13          # zoom dlaždíc (~12 m/px na 49° s. š.)
N = 96          # rozlíšenie výškovej mriežky
SPAN_M = 3200   # šírka výrezu v metroch

CITIES = [
    {"id": "ke",  "city": "Košice",      "label": "Košice – Staré Mesto",   "lat": 48.7206, "lon": 21.2578},
    {"id": "dk1", "city": "Dolný Kubín", "label": "Dolný Kubín – centrum",  "lat": 49.2090, "lon": 19.2960},
    {"id": "dk2", "city": "Dolný Kubín", "label": "Dolný Kubín – juh",      "lat": 49.1985, "lon": 19.3120},
    {"id": "tv",  "city": "Trebišov",    "label": "Trebišov – centrum",     "lat": 48.6286, "lon": 21.7186},
]

UA = {"User-Agent": "Ludomov-prototype/1.0"}
cache = {}

def tile(x, y):
    if (x, y) not in cache:
        url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png"
        data = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read()
        cache[(x, y)] = Image.open(io.BytesIO(data)).convert("RGB")
    return cache[(x, y)]

def world_px(lat, lon):
    n = 256 * 2 ** Z
    x = (lon + 180) / 360 * n
    s = math.sin(math.radians(lat))
    y = (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * n
    return x, y

def elev(px, py):
    tx, ty = int(px // 256), int(py // 256)
    r, g, b = tile(tx, ty).getpixel((int(px) % 256, int(py) % 256))
    return r * 256 + g + b / 256 - 32768

def elev_bilinear(px, py):
    x0, y0 = math.floor(px), math.floor(py)
    fx, fy = px - x0, py - y0
    a, b = elev(x0, y0), elev(x0 + 1, y0)
    c, d = elev(x0, y0 + 1), elev(x0 + 1, y0 + 1)
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy

def overpass(s, w, n, e):
    q = f"""[out:json][timeout:60];
    (way["highway"~"^(motorway|trunk|primary|secondary|tertiary|residential)$"]({s},{w},{n},{e});
     way["waterway"~"^(river|stream)$"]({s},{w},{n},{e}););
    out geom;"""
    data = urllib.parse.urlencode({"data": q}).encode()
    last = None
    for attempt in range(3):
        for host in ("https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"):
            try:
                req = urllib.request.Request(host, data=data, headers=UA)
                return json.loads(urllib.request.urlopen(req, timeout=90).read())
            except Exception as ex:
                last = ex
                time.sleep(5)
    raise last

out = []
for c in CITIES:
    cx, cy = world_px(c["lat"], c["lon"])
    mpp = 156543.03392 * math.cos(math.radians(c["lat"])) / 2 ** Z
    half = SPAN_M / 2 / mpp
    h = []
    for j in range(N):
        for i in range(N):
            px = cx - half + 2 * half * i / (N - 1)
            py = cy - half + 2 * half * j / (N - 1)
            h.append(round(elev_bilinear(px, py), 1))
    # bbox pre Overpass
    dlat = SPAN_M / 2 / 111320
    dlon = SPAN_M / 2 / (111320 * math.cos(math.radians(c["lat"])))
    lines = []
    try:
        res = overpass(c["lat"] - dlat, c["lon"] - dlon, c["lat"] + dlat, c["lon"] + dlon)
        for el in res.get("elements", []):
            geom = el.get("geometry") or []
            tags = el.get("tags", {})
            kind = "water" if "waterway" in tags else ("major" if tags.get("highway") in ("motorway", "trunk", "primary", "secondary") else "minor")
            pts = []
            for p in geom:
                px, py = world_px(p["lat"], p["lon"])
                u = (px - (cx - half)) / (2 * half)
                v = (py - (cy - half)) / (2 * half)
                pts.append([round(u, 4), round(v, 4)])
            if len(pts) >= 2:
                lines.append({"k": kind, "p": pts})
    except Exception as ex:
        print("overpass failed for", c["id"], ex)
    out.append({**c, "n": N, "spanM": SPAN_M, "min": min(h), "max": max(h), "h": h, "lines": lines})
    print(c["id"], "elev", min(h), "-", max(h), "lines", len(lines))

dst = os.path.join(os.path.dirname(__file__), "..", "web", "data", "terrain.json")
with open(dst, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
with open(dst[:-5] + ".js", "w", encoding="utf-8") as f:
    f.write("// Vygenerované tools/fetch_terrain.py – nemeniť ručne\nwindow.LUDOMOV_TERRAIN = ")
    json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    f.write(";\n")
print("saved", os.path.getsize(dst), "bytes")
