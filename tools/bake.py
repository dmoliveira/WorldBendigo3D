"""Bake static ground coverage, sky visibility and game textures.

Run from the repo root with Python 3.12, numpy, opencv-python-headless and
Pillow. Optional arguments: extracted Bendigo materials folder, Poly Haven HDR.
"""
from pathlib import Path
import json
import sys
import math
import cv2
import numpy as np
from PIL import Image

OUT = Path("public/art")
features = json.loads(Path("public/atlas/data/city.geojson").read_text())["features"]
infill = json.loads(Path("public/map/infill.json").read_text())
# Typical eaves of custom exteriors, in metres. Avoid casting a tower's
# silhouette over the entire ground plan.
eaves = {"w37555667": 10, "w1059815492": 8.4, "w1378459027": 10,
         "w179588243": 7, "w211261351": 6, "w823113726": 12, "w822786519": 10,
         "w838398584": 13, "w838398586": 13, "w329659393": 10, "w1075234577": 7,
         "w1075239015": 7, "w351839525": 4.3, "w379003061": 5.1,
         "w276152471": 5.5, "w1414032105": 5.5,
         "w33119552": 6.4, "w222244324": 5.5, "w1127367143": 8.4,
         "w1127367149": 4, "w221803544": 4, "w1299039652": 4, "w1299039653": 4,
         "w563005828": 7.6}


def bake(name, size, centre, metres):
    ppm = size / metres
    mask = np.zeros((size, size, 3), np.uint8)
    mask[:] = (0, 255, 255)  # paved by default where red and green are both zero
    heights = np.zeros((size, size), np.float32)

    def pixels(points):
        return np.rint((np.array(points) - centre) * ppm + size / 2).astype('int32')

    def local(points):
        return pixels((np.array(points) - [144.278283493, -36.75960689]) * [89295, -110979])

    def line(poly, width, rgb):
        cv2.polylines(mask, [poly], False, rgb, max(1, round(width * ppm)), cv2.LINE_AA)

    stone = (0, 0, 255)
    lawn = (0, 255, 255)
    roads, paths, tracks, parks, railway = [], [], [], [], []
    cv2.fillPoly(mask, [pixels([(-340, 54), (-50, -214), (15, -77), (340, -302),
                               (546, -39), (54, 419), (-308, 160)])], stone)
    for _, kind, height, points in infill["buildings"]:
        poly = pixels(points)
        cv2.fillPoly(heights, [poly], height or (2.6 if kind == "shed" else 4.6))
        cv2.fillPoly(mask, [poly], stone)
        line(poly, 1.6, stone)
    for f in features:
        p = f["properties"]
        g = f["geometry"]
        coords = g["coordinates"]
        if g["type"] == "Point":
            continue
        poly = local(coords[0] if g["type"] == "Polygon" else coords)
        if poly.max(axis=0).min() < -100 or poly.min(axis=0).max() > size + 100:
            continue
        if g["type"] == "Polygon":
            if "building" in p:
                h = p.get("building:levels", "1")
                estimate = infill["heights"].get(f["id"], (float(h) if h.isdigit() else 1) * 3.6 + 1)
                cv2.fillPoly(heights, [poly], float(eaves.get(f["id"], p.get("height", estimate))))
                cv2.fillPoly(mask, [poly], stone)
                line(poly, 4, stone)
            elif p.get("leisure") in ("park", "garden", "pitch"):
                parks.append(poly)
            elif p.get("amenity") == "parking":
                cv2.fillPoly(mask, [poly], (220, 0, 255))
        elif g["type"] == "LineString":
            h = p.get("highway")
            if p.get("name") == "Railway Place" and h == "living_street":
                roads.append((poly, 7))
            elif h in ("footway", "cycleway", "steps", "pedestrian", "path", "living_street"):
                paths.append((poly, 6 if h == "pedestrian" else 2.2))
            elif h and h not in ("construction", "proposed"):
                w = {"service": 4, "trunk": 10.5, "primary": 11, "secondary": 9}.get(h, 7)
                roads.append((poly, w))
            elif p.get("railway") == "tram":
                tracks.append(poly)
            elif p.get("railway") == "rail" and not p.get("bridge"):
                railway.append(poly)
            elif f["id"] in ("w222236253", "w222236409"):
                cv2.fillPoly(mask, [poly], stone)
    for poly in parks:
        cv2.fillPoly(mask, [poly], lawn)
    # View Street, the two Ulumbarra flights, Dai Gum San, depot, mine and Railway Place.
    for court in [[(-219, -277), (-173, -236), (-180, -228), (-228, -271)],
                  [(-136, -226), (-130, -220), (-155, -195), (-162, -201)],
                  [(172, -614), (192, -618), (188, -643), (168, -639)],
                  [(365, -492), (385, -514), (412, -493), (396, -469), (367, -476)],
                  [(401, -499), (407, -496), (424, -526), (418, -529)],
                  [(963, -610), (1013, -618), (1017, -590), (971, -583)],
                  [(-734, 579), (-700, 556), (-689, 586), (-721, 606)],
                  [(311, 703), (424, 565), (477, 603), (343, 722)],
                  [(314, 630), (320, 621), (348, 635), (343, 650), (327, 643)],
                  [(345, 634), (378, 560), (389, 565), (356, 638)]]:
        cv2.fillPoly(mask, [pixels(court)], stone)
    for poly in railway:
        line(poly, 4, (182, 0, 255))
    for poly, width in roads:
        line(poly, width + 5, stone)
    for poly, width in paths:
        line(poly, width, stone)
    for poly, width in roads:
        line(poly, width + 0.7, (118, 0, 255))
    for poly, width in roads:
        line(poly, width, (255, 0, 255))
    for poly in tracks:
        line(poly, 3, (235, 0, 255))
    origin = tuple(pixels([[0, 0]])[0])
    cv2.circle(mask, origin, round(10.8 * ppm), stone, -1)
    cv2.circle(heights, origin, round(7.5 * ppm), 1, -1)
    cv2.circle(heights, origin, round(1.4 * ppm), 6, -1)

    # Ray-march the building height field in 16 directions. The highest
    # obstruction on each ray masks a wedge of the cosine-weighted sky.
    occlusion = np.zeros_like(heights)
    for a in np.arange(16) * math.pi / 8:
        blocked = np.zeros_like(heights)
        for d in [1, 2, 3, 5, 8, 12, 18, 26, 37, 53, 76, 109]:
            dx, dy = round(d * math.cos(a)), round(d * math.sin(a))
            src = heights[max(dy, 0):size+min(dy, 0), max(dx, 0):size+min(dx, 0)]
            dst = blocked[max(-dy, 0):size-max(dy, 0), max(-dx, 0):size-max(dx, 0)]
            np.maximum(dst, src * (ppm / d), out=dst)
        blocked *= blocked
        occlusion += blocked / (1 + blocked)
    mask[:, :, 2] = np.clip(255 - cv2.GaussianBlur(occlusion, (0, 0), 1.35) * 11.8, 68, 255)
    mask = np.minimum(255, ((mask.astype("uint16") + 8) // 16) * 16).astype("uint8")
    Image.fromarray(mask).save(OUT / f"{name}.webp", lossless=True, method=4)


if __name__ == "__main__":
    if len(sys.argv) > 1:
        for key in ["sandstone", "brick", "asphalt", "lawn", "path", "slate", "timber", "Harcourt_proxy"]:
            for layer in ["color", "normal"]:
                if layer == "normal" and key not in ("sandstone", "brick", "Harcourt_proxy"):
                    continue
                image = Image.open(Path(sys.argv[1]) / f"{key}_{layer}.png")
                image.thumbnail((768, 768))
                image.save(OUT / (key + ("-n" if layer == "normal" else "") + ".webp"), quality=83)
    if len(sys.argv) > 2:
        sky = cv2.imread(sys.argv[2], cv2.IMREAD_UNCHANGED)
        cv2.imwrite(str(OUT / "light.hdr"), cv2.resize(sky, (512, 256), interpolation=cv2.INTER_AREA))
        sky = np.maximum(0, sky * .42)
        rgb = np.clip(1.12 * sky / (1 + sky), 0, 1) ** (1/2.2)
        Image.fromarray((rgb[:, :, ::-1] * 255).astype("uint8")).save(OUT / "sky.webp", quality=92)
    bake("region", 2048, [460, -900], 3800)
    bake("centre", 4096, [0, -80], 1024)
