"""Audit the shipped map against the handoff geometry, offline.

Pass the download cache to also check estimated plans against their sources.
"""
import json
import sys
from pathlib import Path

import shapely as shp
from footprints import BOUNDS, OUT, align, base_map, local, read_tile


def check(cache=None):
    base, protected, _ = base_map()
    data = json.loads(OUT.read_text())
    plans = {key: shp.Polygon(points) for key, _, _, points in data["buildings"]}
    assert len(plans) == len(data["buildings"]) and plans.keys().isdisjoint(base)
    assert data["heights"].keys() <= base.keys()
    assert set(data["fitted"]) <= plans.keys()
    rings = list(plans.values())
    assert all(g.is_valid and g.area > 0 and BOUNDS.contains(g) for g in rings)
    tree = shp.STRtree(rings)
    a, b = tree.query(rings, predicate="intersects")
    assert (a == b).all(), "Intersecting supplementary buildings"
    conflicts = tree.query(protected, predicate="intersects")[1]
    assert not len(conflicts), [list(plans)[i] for i in conflicts[:10]]
    print(f"{len(base)} handoff + {len(plans)} additional = {len(base) + len(plans)} outlines; "
          f"{sum(g.area for g in rings):,.1f} m² added, no conflicts")
    if cache is None:
        return
    heritage = json.loads((cache / "bendigo-heritage.json").read_text())
    sites = {f["properties"]["vhr_num"]: local(f) for f in heritage["features"]}
    for key in ("H0119", "H1334", "H0793"):
        assert sites[key].contains(plans["study:" + key]), key
    tile = list(read_tile(cache / "bendigo-311223101.jsonl.gz"))
    imagery = {k: g for k, g, _ in align(base, tile)}
    fits = [(imagery[k], plans[k]) for k in data["fitted"]]
    shared = min(a.intersection(b).area / a.area for a, b in fits)
    shift = max(a.centroid.distance(b.centroid) for a, b in fits)
    edge = max(a.hausdorff_distance(b) for a, b in fits)
    assert shared >= .95 and shift <= .35 and edge <= .75
    print(f"Three plans within registered sites; {len(fits)} edge fits retain ≥{shared:.2%} of source "
          f"area, centre shift ≤{shift:.3f} m, boundary difference ≤{edge:.3f} m")


if __name__ == "__main__":
    check(Path(sys.argv[1]) if len(sys.argv) > 1 else None)
