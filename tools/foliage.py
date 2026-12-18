"""Render repeatable, cutout leaf clusters and distant tree impostors."""
from PIL import Image, ImageDraw
import random
import math

random.seed(1849)
rand = random.uniform


def bough(draw, x, y, length, angle, level, thickness):
    x2, y2 = x + math.sin(angle) * length, y - math.cos(angle) * length
    draw.line((x, y, x2, y2), fill=(67, 56, 42), width=max(1, int(thickness)))
    if level > 0:
        for i in (-1, 0, 1):
            bough(draw, x2, y2, length * rand(.53, .78), angle + i * rand(.35, 1.0) + rand(-.25, .25),
                  level - 1, thickness * .59)
    else:
        clumps.append((x2, y2, length, rand(.62, 1.15)))


for n in range(3):
    im = Image.new("RGBA", (1024, 1024), (83, 106, 40, 0))
    draw = ImageDraw.Draw(im)
    clumps = []
    if n == 0:
        for i in range(23):
            a = i * 2.4
            r = rand(20, 225)
            bough(draw, 512, 512, r, a, 2, 5)
    else:
        draw.line((512, 1024, 512, 597), (73, 62, 44), 33)
        for i in range(11):
            bough(draw, 512, rand(505, 765), rand(95, 181), rand(-1.2, 1.2), 4, 20)
    clumps.sort(key=lambda a: -a[1] + rand(-150, 150))
    for x, y, l, shade in clumps:
        size = rand(32, 75) if n else rand(40, 94)
        light = shade * (1.42 - y / 1180)
        for _ in range(118):
            a = rand(0, math.tau)
            r = size * (rand(0, 1) ** .62)
            u, v = x + r * math.cos(a), y + r * math.sin(a) * .84
            f = rand(.64, 1.18) * light * (1 + (y - v) / size * .46)
            s = rand(2, 6) * (1.65 if not n else 1)
            base = (116, 142, 51) if n != 2 else (80, 120, 64)
            draw.ellipse((u-s*1.26, v-s, u+s*1.26, v+s), tuple(min(255, int(c*f)) for c in base))
    im.thumbnail((768, 768))
    im.save(f"public/art/leaves{n}.webp", quality=86)
