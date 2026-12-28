# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["netCDF4==1.7.2", "numpy==1.26.4"]
# ///
"""Build the regional snapshot. Inputs are public and checksum pinned."""
import csv
import gzip
import hashlib
import io
import json
import os
import sys
from collections import defaultdict
from pathlib import Path
from urllib.request import urlopen

import numpy as np
from netCDF4 import Dataset

ATLAS = "https://raw.githubusercontent.com/IPCC-WG1/Atlas/ed29da33d38ae767d19caafd4cde06042cbe00f4/reference-regions/"
NOAA = ("https://www.ncei.noaa.gov/data/international-best-track-archive-for-climate-stewardship-"
        "ibtracs/v04r01/access/csv/ibtracs.since1980.list.v04r01.csv")
ZEN = "https://zenodo.org/api/records/{}/files/{}/content"


def fetch(url, digest):
    cache = Path(os.environ["KIROCREW_SCRATCH"]) / digest if "KIROCREW_SCRATCH" in os.environ else None
    if cache and cache.exists():
        data = cache.read_bytes()
    else:
        with urlopen(url, timeout=420) as response:
            data = response.read()
    actual = (hashlib.md5 if len(digest) == 32 else hashlib.sha256)(data).hexdigest()
    if actual != digest:
        raise ValueError(f"Review changed input {url} ({actual})")
    if cache and not cache.exists():
        with cache.open("xb") as f:
            f.write(data)
    return data


def shapes(name, digest, monsoon=False):
    rows = []
    for f in json.loads(fetch(ATLAS + name + ".geojson", digest))["features"]:
        p, geom = f["properties"], f["geometry"]
        key = p["name"] if monsoon else p["Acronym"]
        if geom["type"] not in ("Polygon", "MultiPolygon"):
            raise ValueError(key)
        polys = geom["coordinates"]
        for poly in ([polys] if geom["type"] == "Polygon" else polys):
            x, y = zip(*(point[:2] for point in poly[0]))
            if min(x) < -180.001 or max(x) > 180.001:
                raise ValueError(key)
            rows.append([key, p.get("Name", key), [min(x), min(y), max(x), max(y)], poly])
    return rows


def temperatures():
    for state, digest in [("without", "741aabc15f31c92dad2c6de034c791e5"),
                          ("with", "a07490a9a0cc70a5e4a576bfe1af1cbc")]:
        name = "Climate_change_RCP45_" + state + "_AMOC_collapse.nc"
        raw = fetch(ZEN.format(15490235, name), digest)
        with Dataset("model", memory=raw) as ds:
            lat, lon = ds["lat"][:].data, ds["lon"][:].data
            y, x = np.argsort(lat), np.argsort(lon)
            np.testing.assert_allclose(lat[y], np.arange(-90, 90.25, .25))
            np.testing.assert_allclose(lon[x], np.arange(-180, 180.25, .25))
            # Integrate over 5° boxes, splitting edge samples.
            edges = np.r_[0.5, np.ones(19), 0.5]
            bands = np.arange(36)[:, None] * 20 + np.arange(21)
            columns = np.arange(72)[:, None] * 20 + np.arange(21)
            weights = np.cos(np.deg2rad(lat[y][bands])) * edges
            for season in ("DJF", "JJA"):
                field = ds["TEMP_2m_" + season]
                if field.units != "deg C" or field.dimensions != ("lat", "lon"):
                    raise ValueError(name)
                v = field[:].filled(np.nan)[y][:, x]
                means = (v[:, columns] @ edges) / edges.sum()
                avg = (means[bands] * weights[:, :, None]).sum(1) / weights.sum(1)[:, None]
                yield [round(float(n), 1) if np.isfinite(n) else None for n in avg.flat]


def storms():
    raw = fetch(NOAA, "aff81905546db64b2fc25f18dbeafe2e0804f5a0fb65b94a41fcf1ea4c12d50e")
    rows = csv.DictReader(io.TextIOWrapper(io.BytesIO(raw), encoding="utf-8-sig"))
    next(rows)  # units
    counts = defaultdict(set)
    for row in rows:
        if row["TRACK_TYPE"] != "main" or not 1981 <= int(row["ISO_TIME"][:4]) <= 2020:
            continue
        if row["USA_SSHS"].strip() not in ("3", "4", "5"):
            continue
        lat, lon = float(row["LAT"]), float(row["LON"])
        if not (-90 <= lat < 90 and -360 <= lon <= 360 and row["SID"].strip()):
            raise ValueError("Track position or id")
        counts[int((lat + 90) // 5) * 72 + int((lon + 180) % 360 // 5)].add(row["SID"])
    if len(set.union(*counts.values())) != 971:
        raise ValueError("Storm subset changed")
    return {k: len(v) for k, v in counts.items()}


def regional():
    return dict(version=1, regions=shapes("IPCC-WGI-reference-regions-v4",
                "fa12b8134bd9f125cbc596821ab195194b114b93c1d171077a6689ed5c8a7e03"),
                monsoons=shapes("monsoons", "cb8ef8be7db369c2e02fd0862747d41952554c72e67fafa1fd96e5e0cade8546", True),
                seasons=list(temperatures()), tracks=storms())

def compound():
    import subprocess
    import tempfile
    digest = "51919ad3c82c8e42f3098b4bfe761e25"
    raw = fetch(ZEN.format(17465141, "CRU-based%20SPI-STI.zip"), digest)
    both = np.ones((480, 300, 720), dtype=bool)
    valid = np.ones((300, 720), dtype=bool)
    with tempfile.NamedTemporaryFile(dir=os.getenv("KIROCREW_SCRATCH")) as archive:
        archive.write(raw)
        archive.flush()
        del raw
        for key in ["SPI", "STI"]:
            name = f"Global_CRU_1month_timescale_{key}_0.5degree_1958_2024.nc4"
            blob = subprocess.check_output(["unzip", "-p", archive.name, name])
            with Dataset("cru", memory=blob) as ds:
                np.testing.assert_array_equal(ds["lat"][:], np.arange(89.75, -60, -.5))
                np.testing.assert_array_equal(ds["lon"][:], np.arange(-179.75, 180, .5))
                np.testing.assert_array_equal(ds["time"][:], np.arange(1, 805))
                if ds["time"].units != "month since 1957-12-20" or ds[key].dimensions != ("time", "lat", "lon"):
                    raise ValueError("Unexpected CRU period or axes")
                start = (1981 - 1958) * 12
                for i in range(0, 480, 12):
                    v = ds[key][start+i:start+i+12].filled(np.nan)
                    valid &= np.isfinite(v).all(axis=0)
                    both[i:i+12] &= (v <= -1 if key == "SPI" else v >= 1)
            del blob
    counts = both.sum(0)
    return [None] * (60 * 720) + [int(c) if ok else None for c, ok in zip(counts[::-1].flat, valid[::-1].flat)]


if __name__ == "__main__":
    data = regional()
    data["hot"] = compound()
    raw = json.dumps(data, allow_nan=False, separators=(",", ":")).encode()
    payload = gzip.compress(raw, mtime=0)
    print("Bytes", len(payload), "SHA256", hashlib.sha256(payload).hexdigest(), file=sys.stderr)
    print("Paired cells", sum(n is not None for n in data["hot"]), file=sys.stderr)
    sys.stdout.buffer.write(payload)
