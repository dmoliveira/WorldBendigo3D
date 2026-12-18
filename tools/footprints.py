"""Prepare the supplemental map layer. Run from the repository root.

Usage: python tools/footprints.py /path/to/download-cache
Requires Python 3.12, NumPy and Shapely 2. The game never calls these services.
"""
import gzip
import hashlib
import json
from collections import Counter
from pathlib import Path
import sys
from urllib.request import urlopen

import numpy as np
import shapely as shp
from shapely.affinity import rotate, translate
from shapely.geometry import shape

TILE = ("https://bfppub.z5.web.core.windows.net/2026-11-12/global-buildings.geojsonl/"
        "RegionName=Australia/quadkey=311223101/part-00195-4b4e6876-7466-49a9-940f-834dab87ccde.c000.csv.gz")
DIGEST = "ee1d1b297060d8a38705b0c4cb856e7f386c0726811c93b83c847b3226d44797"
VICTORIA = ("https://opendata.maps.vic.gov.au/geoserver/wfs?service=WFS&request=GetFeature&version=1.0.0"
            "&typeName=open-data-platform:building_polygon&outputFormat=application%2Fjson"
            "&srsName=EPSG:4326&bbox=144.2666,-36.7684,144.3003,-36.7345,EPSG:4326")
HERITAGE = VICTORIA.replace("building_polygon", "heritage_register").split("&bbox=")[0] + (
    "&bbox=144.2670,-36.7680,144.3000,-36.7350,EPSG:4326")
BOUNDS = shp.box(-1040, -2780, 1960, 980)
OUT = Path("public/map/infill.json")


def source(cache, name, url):
    path = cache / name
    if not path.exists():
        cache.mkdir(parents=True, exist_ok=True)
        with urlopen(url, timeout=60) as response:
            path.write_bytes(response.read())
    return path


def local(feature):
    return shp.transform(shape(feature["geometry"]),
                         lambda xy: (xy - [144.278283493, -36.75960689]) * [89295, -110979])


def base_map():
    buildings, protected, residential = {}, [], []
    for feature in json.loads(Path("public/atlas/data/city.geojson").read_text())["features"]:
        p = feature["properties"]
        geom = local(feature)
        if geom.geom_type == "Polygon":
            if p.get("building"):
                buildings[feature["id"]] = (geom, p)
                protected.append(geom.buffer(.18))
            if p.get("landuse") == "residential":
                residential.append(geom)
            if p.get("leisure") in ("pitch", "playground", "track") or p.get("natural") == "water":
                protected.append(geom)
        if geom.geom_type != "LineString":
            continue
        if p.get("railway") in ("tram", "rail", "light_rail"):
            protected.append(geom.buffer(2.4))
        elif p.get("waterway") and "tunnel" not in p:
            protected.append(geom.buffer(1.5))
        elif "highway" in p:
            road = p["highway"]
            radius = {"trunk": 5, "primary": 5.5, "secondary": 4.5, "service": 1.2,
                      "path": 1.1, "cycleway": 1.1, "footway": 1.1, "steps": 1.1}.get(road, 3.5)
            protected.append(geom.buffer(radius, cap_style="flat"))
    return buildings, protected, shp.STRtree(residential)


def read_tile(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != DIGEST:
        raise ValueError("Unexpected Microsoft tile revision")
    with gzip.open(path, "rt") as lines:
        for n, line in enumerate(lines, 1):
            item = json.loads(line)
            x, y = item["geometry"]["coordinates"][0][0]
            if 144.265 < x < 144.302 and -36.77 < y < -36.733:
                poly = local(item)
                if poly.is_valid and BOUNDS.intersects(poly):
                    yield f"ms:{n}", poly, item["properties"]["height"]


def matches(buildings, candidates, threshold):
    tree = shp.STRtree([poly for _, poly, _ in candidates])
    for key, (foot, tags) in buildings.items():
        if tags["building"] == "roof":
            continue
        for i in tree.query(foot):
            _, poly, height = candidates[i]
            shared = foot.intersection(poly).area
            iou = shared / (foot.area + poly.area - shared)
            if iou >= threshold:
                yield key, foot, poly, height


def align(buildings, candidates):
    # A local image-to-map registration, not a change to the handoff datum.
    offsets = [[a.centroid.x-b.centroid.x, a.centroid.y-b.centroid.y]
               for _, a, b, _ in matches(buildings, candidates, .62)]
    if len(offsets) < 100:
        raise ValueError("Not enough independent controls to align this tile")
    dx, dz = np.round(np.median(offsets, axis=0), 2)
    print(f"{len(offsets)} control footprints, median alignment: {dx:+} m east, {dz:+} m south")
    return [(key, translate(poly, dx, dz), height) for key, poly, height in candidates]


def read_vicmap(path):
    for item in sorted(json.loads(path.read_text())["features"], key=lambda f: f["properties"]["pfi"]):
        for i, poly in enumerate(local(item).geoms):
            yield f"vic:{item['properties']['pfi']}:{i}", poly, None


def view_street(path):
    # The register boundaries include open land. Constrain our estimates to
    # those sites rather than extruding whole lots or the merged gallery roof.
    lots = {f["properties"]["vhr_num"]: local(f) for f in json.loads(path.read_text())["features"]}
    anchor = json.loads(Path("public/atlas/data/sites.json").read_text())["n8079517217"]
    for key, height, ring in [
        ("H0119", 15, [(-16, 4), (-16, -16), (-12, -16), (-12, -35), (12, -35), (12, -16),
                       (23, -16), (23, 4), (14, 4), (14, 10), (-6, 10), (-6, 4)]),
        ("H1334", 10, [(-29.5, -13), (-17.3, -13), (-17.3, 8), (-29.5, 8)]),
        ("H0793", 9, [(-46, -13), (-35, -13), (-35, 1), (-46, 1)]),
    ]:
        poly = translate(rotate(shp.Polygon(ring), .818, (0, 0), use_radians=True), anchor["x"], anchor["z"])
        if not lots[key].contains(shp.set_precision(poly, .1)):
            raise ValueError(f"Review {key}: building exceeds registered extent")
        yield "study:" + key, poly, height


def fit_edges(aerial, accepted, fixed):
    """Recover roofs whose edges just graze a protected corridor or neighbour."""
    for key, roof, height in aerial:
        if key in accepted or roof.area < 15 or roof.interiors or not BOUNDS.contains(roof):
            continue
        hits = fixed.query(roof, predicate="intersects")
        if not hits.size:
            continue
        obstacles = shp.union_all(fixed.geometries.take(hits))
        if obstacles.intersection(roof).area > .05 * roof.area:
            continue
        # Allow for eaves, but never translate the whole roof to force a fit.
        cut = roof.difference(obstacles.buffer(.2, join_style="mitre"))
        # Compare the rounded output to the full-precision source. Otherwise
        # GEOS also snaps the source onto the output's decimetre grid.
        wall = shp.set_precision(shp.set_precision(cut.simplify(.12), .1), 0)
        if (wall.geom_type == "Polygon" and not wall.interiors and wall.intersection(roof).area >= .95 * roof.area
                and roof.hausdorff_distance(wall) <= .75 and roof.centroid.distance(wall.centroid) <= .35):
            yield key, wall, height


def prepare(cache):
    buildings, protected, suburbs = base_map()
    aerial = align(buildings, list(read_tile(source(cache, "bendigo-311223101.jsonl.gz", TILE))))
    # Only use height estimates for close matches without better map attributes.
    heights = {}
    for key, _, _, h in matches(buildings, aerial, .72):
        p = buildings[key][1]
        if h and 2.5 <= h <= 40 and not {"height", "building:levels", "name"} & p.keys():
            heights[key] = round(h, 1)

    additions = []
    studies = list(view_street(source(cache, "bendigo-heritage.json", HERITAGE)))
    vicmap = read_vicmap(source(cache, "bendigo-vic.json", VICTORIA))
    for source_layer in (studies, vicmap, aerial, None):
        fixed = shp.STRtree(protected)
        if source_layer is None:
            # Run last to keep every previously accepted outline intact.
            fitted_start = len(additions)
            source_layer = fit_edges(aerial, {row[0] for row in additions}, fixed)
        candidates = []
        for key, poly, h in source_layer:
            if poly.area < 15 or poly.interiors or not BOUNDS.contains(poly):
                continue
            poly = shp.set_precision(poly, .1)
            if poly.geom_type != "Polygon" or poly.interiors or not poly.is_valid:
                continue
            if fixed.query(poly, predicate="intersects").size:
                continue
            candidates.append((key, poly, h))
        # Larger polygons win over overlapping sheds within a layer.
        tree = shp.STRtree([p for _, p, _ in candidates])
        keep = set()
        for i in sorted(range(len(candidates)), key=lambda j: -candidates[j][1].area):
            key, poly, h = candidates[i]
            if any(j in keep for j in tree.query(poly, predicate="intersects")):
                continue
            keep.add(i)
            protected.append(poly.buffer(.18))
            house = bool(suburbs.query(poly.centroid, predicate="within").size)
            kind = "shed" if poly.area < 48 else "house" if house and poly.area < 430 else "yes"
            points = [[round(x, 1), round(z, 1)] for x, z in list(poly.exterior.coords)[:-1]]
            additions.append([key, kind, round(h, 1) if h and 2.5 <= h <= 40 else None, points])
    if not {key for key, _, _ in studies} <= {row[0] for row in additions}:
        raise ValueError("A View Street model conflicts with the base map")
    polys = [shp.Polygon(row[3]) for row in additions]
    if len(shp.STRtree(polys).query(polys, predicate="intersects")[0]) != len(polys):
        raise ValueError("Supplementary buildings overlap after rounding")
    print("New footprints:", Counter(a[0].split(":")[0] for a in additions),
          Counter(a[1] for a in additions))
    fitted = [row[0] for row in additions[fitted_start:]]
    print("Of these, edge-fitted estimates:", len(fitted))
    print("Height estimates:", len(heights), "on existing buildings and",
          sum(a[2] is not None for a in additions), "on additions")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    data = {"credits": "See NOTICE.md and licenses/CDLA-Permissive-2.0.txt",
            "heights": heights, "fitted": fitted, "buildings": additions}
    OUT.write_text(json.dumps(data, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    prepare(Path(sys.argv[1]))
