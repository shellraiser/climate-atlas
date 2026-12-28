# /// script
# requires-python = ">=3.9,<3.13"
# dependencies = ["netCDF4==1.7.2", "numpy==1.26.4"]
# ///
"""Print the pinned snapshot, or verify it with --check."""
import argparse
from hashlib import sha256
import json
import math
from pathlib import Path
import sys
from urllib.request import urlopen

import numpy as np
from netCDF4 import Dataset

NE = ("https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/"
      "geojson/ne_10m_populated_places_simple.geojson")
GRID = ("https://wbg-cckp.s3.us-west-2.amazonaws.com/data/cmip6-x0.25/"
        "{v}/ensemble-all-ssp245/climatology-{v}-annual-mean_cmip6-x0.25_"
        "ensemble-all-ssp245_climatology_median_2040-2059.nc")
DIGEST = {
    "ne": "fd3fa867a320cbd5c5b6bb5bc550afeec2939fb2cef688e508007282a55ac42f",
    "hd35": "21cd1bbeb1b1e97efa3298b41ab0e08618ed1aac062f2b090ad97a8a59e18638",
    "hi35": "2b9e5830cc752a839d6ea2544b8535d7d4ff146e332f6b5272fa0f72ec59e151",
    "id": "c6f4a38ae59bcd949f882f0532c2c57da8b603219971becb1d97e256f2c4a949",
    "cdd": "e42d1a34f15970a8198d8fc1ac6908171eb652815706e0e22e6a35574c016e10",
    "rx1day": "b68061f268f3aebf238652882bba535fe18bad156e00173c1303f0dd0fa37e0f",
}
METRICS = {
    "hd35": ("Hot days", "days/year", "Days when the high reaches 35°C (95°F) or more."),
    "hi35": ("Heat index", "days/year", "Days with a heat index of at least 35°C (95°F). This includes humidity and can overlap with hot days."),
    "id": ("Ice days", "days/year", "Days when the high stays below 0°C (32°F)."),
    "cdd": ("Longest dry spell", "days", "Longest run each year with less than 1 mm of precipitation per day. Water supplies also depend on local sources and demand."),
    "rx1day": ("Wettest day", "mm", "Most precipitation in one day each year, including snow as water. Flooding also depends on terrain and drainage."),
}
SOURCES = [
    ("World Bank Climate Change Knowledge Portal · CMIP6 projections, sampled and rounded", "https://climateknowledgeportal.worldbank.org/"),
    ("World Bank · CMIP6 0.25° dataset and license", "https://datacatalog.worldbank.org/infrastructure-data/search/dataset/0042297/climate-change-knowledge-portal-projected-climate-data-cmip6-0-25-degree"),
    ("World Bank · models and indicators", "https://climateknowledgeportal.worldbank.org/metadata"),
    ("World Bank · original grids", "https://registry.opendata.aws/wbg-cckp/"),
    ("WCRP · CMIP6 models and institutions", "https://wcrp-cmip.github.io/CMIP6_CVs/docs/CMIP6_source_id_licenses.html"),
    ("Creative Commons Attribution 4.0", "https://creativecommons.org/licenses/by/4.0/"),
    ("Natural Earth · populated places v5.1.2, public domain", NE),
]


def fetch(key, url):
    with urlopen(url, timeout=90) as response:
        raw = response.read()
    if sha256(raw).hexdigest() != DIGEST[key]:
        raise ValueError(f"Source changed, review before rebuilding: {url}")
    return raw


def places():
    selected = {}
    for feature in json.loads(fetch("ne", NE))["features"]:
        p = feature["properties"]
        if p["pop_max"] < 100000:
            continue
        name, region, country = (str(p[k] or "").strip() for k in ("name", "adm1name", "adm0name"))
        lon, lat = feature["geometry"]["coordinates"]
        if not (name and country and -90 <= lat <= 90 and -180 <= lon <= 180):
            raise ValueError(p["ne_id"])
        key = country, region, name
        if key in selected and selected[key][0] >= p["pop_max"]:
            continue
        row = dict(id=f"ne-{p['ne_id']}", name=name, region=region, country=country,
                   lat=lat, lon=lon, values={})
        selected[key] = p["pop_max"], row
    return [selected[key][1] for key in sorted(selected)]


def value(v, raw):
    if np.ma.is_masked(raw):
        return None
    x = float(raw)
    if not math.isfinite(x) or x < 0 or (v != "rx1day" and x > 366):
        raise ValueError((v, x))
    return round(x, 3 if v == "rx1day" else 2)


def sample(v, rows):
    with Dataset("grid", memory=fetch(v, GRID.format(v=v))) as ds:
        field = ds[f"climatology-{v}-annual-mean"]
        if field.units != METRICS[v][1].split("/")[0] or field.shape != (1, 721, 1440):
            raise ValueError((v, field.units, field.shape))
        lat, lon, data = ds["lat"][:].data, ds["lon"][:].data, field[0]
        np.testing.assert_array_equal(lat, np.arange(-90, 90.25, 0.25))
        np.testing.assert_array_equal(lon, np.arange(-180, 180, 0.25))
        for row in rows:
            y, x = row["lat"], row["lon"]
            i, j = round((y + 90) * 4), round((x + 180) * 4) % len(lon)
            row["values"][v] = value(v, data[i, j])
            # Cross-check against a direct search of the original coordinate axes.
            dy, dx = abs(lat - y), abs((lon - x + 180) % 360 - 180)
            if dy[i] > dy.min() + 1e-10 or dx[j] > dx.min() + 1e-10:
                raise ValueError(row["id"])


def verify(rows):
    if len(rows) != 3088 or len({r["id"] for r in rows}) != len(rows):
        raise ValueError("Unexpected places or duplicate IDs")
    us = sum(r["country"] == "United States of America" for r in rows)
    if len({r["country"] for r in rows}) != 180 or us != 281:
        raise ValueError("Coverage changed")
    if value("hd35", np.ma.masked) is not None or value("hd35", 0) != 0:
        raise ValueError("Missing values must differ from zero")
    # Direct NetCDF reads at [time=0, row, column] in METRICS order.
    checks = {
        "Philadelphia": (10, 3.8, 4.6, 14.55, 51.961),   # 520,419
        "Phoenix": (162.3, 58.35, 0, 81.55, 26.957),   # 494,272
        "Singapore": (0, 35.15, 0, 9.35, 39.804),      # 365,1135
        "Mumbai": (4.75, 76.05, 0, 98.8, 102.218),     # 436,1012
        "Reykjavík": (0, 0, 28.2, 13.45, 28.876),      # 617,632
    }
    for name, expected in checks.items():
        row, = (r for r in rows if r["name"] == name)
        if row["values"] != dict(zip(METRICS, expected)):
            raise ValueError(row)
    phil = next(r for r in rows if r["id"] == "ne-1159151243")
    if (phil["name"], phil["region"], phil["lat"], phil["lon"]) != ("Philadelphia", "Pennsylvania", 39.945942, -75.179841):
        raise ValueError(phil)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    rows = places()
    for v in METRICS:
        sample(v, rows)
    verify(rows)
    snapshot = {
        "version": 1, "asOf": "2026-12-28",
        "scope": "3,088 places worldwide from Natural Earth with a population estimate of at least 100,000. Coverage varies by country.",
        "method": "World Bank CMIP6 projections for 2040–2059 under SSP2-4.5, an intermediate emissions path. Each value is the median across models of a 20-year annual average at the nearest 0.25° grid point. Higher means more exposure within that measure.",
        "limits": "Regional estimates can miss urban heat, coastal and mountain conditions. Heat measures overlap. Missing means unknown. These figures do not measure flood, wildfire, storm, sea level or water supply risk. Check local hazards before moving.",
        "sources": [dict(title=t, url=u) for t, u in SOURCES],
        "hazards": [dict(id=v, label=l, unit=u, period="2040–2059 · SSP2-4.5", description=d)
                    for v, (l, u, d) in METRICS.items()],
        "places": rows,
    }
    payload = (json.dumps(snapshot, allow_nan=False, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
    if args.check:
        if (Path(__file__).parent / "public" / "places.json").read_bytes() != payload:
            raise ValueError("Snapshot differs from rebuild")
    else:
        sys.stdout.buffer.write(payload)
    missing = sum(x is None for r in rows for x in r["values"].values())
    print(f"{len(rows)} places, {missing} nulls, {len(payload)} bytes, SHA256 {sha256(payload).hexdigest()}", file=sys.stderr)


if __name__ == "__main__":
    main()
