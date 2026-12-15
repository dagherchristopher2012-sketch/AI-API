"""Build the world map outline used on the Explore page.

Input:  Natural Earth 1:110m Admin 0 countries (public domain), v5.1.2:
        https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_110m_admin_0_countries.geojson
Output: public/data/geo/world-110m.json  — SVG path strings in the Equal Earth projection.

Run (Python 3, standard library only):
    python3 scripts/geo/build_world_paths.py path/to/ne_110m_admin_0_countries.geojson public/data/geo/world-110m.json
"""
import json, math, re, sys

A1, A2, A3, A4 = 1.340264, -0.081106, 0.000893, 0.003796
M = math.sqrt(3) / 2

def equal_earth(lon, lat):
    lam, phi = math.radians(lon), math.radians(lat)
    th = math.asin(M * math.sin(phi))
    t2, t6 = th * th, th ** 6
    x = lam * math.cos(th) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)))
    y = th * (A1 + A2 * t2 + t6 * (A3 + A4 * t2))
    return x, y

XMAX, _ = equal_earth(180, 0)
_, YMAX = equal_earth(0, 90)
W = 1000.0
S = W / (2 * XMAX)
H = round(2 * YMAX * S, 1)

def px(lon, lat):
    x, y = equal_earth(lon, lat)
    return (x + XMAX) * S, (YMAX - y) * S

def ring_path(ring):
    pts, out = [px(*c[:2]) for c in ring], []
    last = None
    for x, y in pts:
        p = (round(x, 1), round(y, 1))
        if p != last:
            out.append(p)
            last = p
    if len(out) < 3:
        return ""
    return "M" + "L".join(f"{x:g},{y:g}" for x, y in out) + "Z"

src, dst = sys.argv[1], sys.argv[2]
features = json.load(open(src, encoding="utf-8"))["features"]
countries = []
for f in features:
    p = f["properties"]
    iso = p["ISO_A3_EH"] if p["ISO_A3_EH"] != "-99" else p["ADM0_A3"]
    if iso == "ATA":
        continue  # Antarctica: no water-stress data and no data centres; omitted to save space
    g = f["geometry"]
    polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
    d = "".join(ring_path(r) for poly in polys for r in poly)
    countries.append({"iso3": iso, "name": p["NAME"], "d": d})
countries.sort(key=lambda c: c["name"])
# Crop the bottom: with Antarctica omitted, the map ends well above the projection's edge.
ys = [float(v.split(",")[1]) for c in countries for v in re.findall(r"-?[\d.]+,-?[\d.]+", c["d"])]
H = round(max(ys) + 4, 1)
json.dump({"source": "Natural Earth 1:110m Admin 0 countries v5.1.2 (public domain)", "projection": "Equal Earth",
           "width": W, "height": H, "countries": countries}, open(dst, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
print(len(countries), "countries", W, "x", H)
