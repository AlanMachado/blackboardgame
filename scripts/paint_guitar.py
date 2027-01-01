"""Paints the materials of the Virtual Guitar into src/guitar/paint.

Run it again after changing an outline in src/guitar/outlines.ts:
    pip install numpy scipy pillow && python3 scripts/paint_guitar.py

The fretboard comes from scripts/fretboard_from_photos.py. Everything here is made up from
noise and light, in the colours of Alan's own guitar. Hardware, strings and every edge are drawn in
SVG on top, and stay sharp at any zoom.
"""

import re
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates, zoom

ROOT = Path(__file__).resolve().parent.parent
OUTLINES = (ROOT / "src/guitar/outlines.ts").read_text()
OUT = ROOT / "src/guitar/paint"
random = np.random.default_rng(7)

LIGHT = np.array([-0.38, -0.62, 0.69])
LIGHT /= np.linalg.norm(LIGHT)


def outline(name):
    """The points of a path, which only uses M, C, L and Z."""
    source = re.search(rf"export const {name} =\s*((?:'[^']*'\s*\+?\s*)+);", OUTLINES)[1]
    path = "".join(re.findall(r"'([^']*)'", source))
    points, now = [], None
    for command, rest in re.findall(r"([MCLZ])([^MCLZ]*)", path):
        numbers = np.array([float(n) for n in re.findall(r"-?[\d.]+", rest)]).reshape(-1, 2)
        if command in "ML":
            points += list(numbers)
            now = numbers[-1]
        elif command == "C":
            for a, b, c in numbers.reshape(-1, 3, 2):
                t = np.linspace(0, 1, 60)[1:, None]
                points += list((1 - t) ** 3 * now + 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t**2 * b + t**3 * c)
                now = c
    return np.array(points)


class Canvas:
    """A part of the guitar, in millimetres, at a number of pixels for each."""

    def __init__(self, x, y, width, height, scale):
        self.x, self.y, self.scale = x, y, scale
        self.shape = (round(height * scale), round(width * scale))
        rows, columns = np.mgrid[: self.shape[0], : self.shape[1]]
        self.mx, self.my = x + (columns + 0.5) / scale, y + (rows + 0.5) / scale

    def mask(self, points, grow=0):
        image = Image.new("L", (self.shape[1] * 2, self.shape[0] * 2))
        place = [((px - self.x) * self.scale * 2, (py - self.y) * self.scale * 2) for px, py in points]
        ImageDraw.Draw(image).polygon(place, fill=255)
        mask = np.asarray(image.resize(self.shape[::-1], Image.BOX), float) / 255
        if grow:
            mask = (distance_transform_edt(mask < 0.5) < grow * self.scale).astype(float)
        return mask

    def noise(self, length, width, octaves=4, falloff=0.55):
        """Smooth noise whose features are about this long and wide, from about -1 to 1."""
        total, strength = np.zeros(self.shape), 1.0
        height_mm, width_mm = self.shape[0] / self.scale, self.shape[1] / self.scale
        for _ in range(octaves):
            size = (max(4, int(height_mm / width) + 4), max(4, int(width_mm / length) + 4))
            coarse = random.standard_normal(size)
            where = np.stack([(self.my - self.y) / width + 1, (self.mx - self.x) / length + 1])
            total += strength * map_coordinates(coarse, where, order=3, mode="reflect")
            length, width, strength = length / 2, width / 2, strength * falloff
        return total / total.std() / 2

    def blur(self, mask, millimetres):
        return gaussian_filter(mask, millimetres * self.scale)

    def shadow(self, mask, x, y, soft):
        moved = np.roll(mask, (round(y * self.scale), round(x * self.scale)), (0, 1))
        return self.blur(moved, soft)


def rgb(hexadecimal):
    return np.array([int(hexadecimal[i : i + 2], 16) for i in (1, 3, 5)]) / 255


def mix(a, b, amount):
    return a + (b - a) * np.clip(amount, 0, 1)[..., None]


def ramp(value, *stops):
    """A colour for each value, between stops of (value, colour)."""
    places = [place for place, _ in stops]
    colours = np.array([rgb(colour) for _, colour in stops])
    return np.stack([np.interp(value, places, colours[:, channel]) for channel in range(3)], -1)


def smooth(low, high, value):
    t = np.clip((value - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def rounded(canvas, mask, radius):
    """Which way each pixel of a slab with rounded edges faces, and how far it is from the edge."""
    inside = distance_transform_edt(mask > 0.5) / canvas.scale
    outside = distance_transform_edt(mask <= 0.5) / canvas.scale
    dy, dx = np.gradient(canvas.blur(inside - outside, 0.6))
    length = np.maximum(np.hypot(dx, dy), 1e-6)
    tilt = 1.25 * (1 - smooth(0, radius, inside)) ** 1.3
    normal = np.stack([-dx / length * np.sin(tilt), -dy / length * np.sin(tilt), np.cos(tilt)], -1)
    return normal, inside


def lacquered(canvas, colour, normal, sheen):
    """Lights a colour under clear lacquer, with a window and a dark room reflected in it."""
    diffuse = np.clip(normal @ LIGHT, 0, 1) / LIGHT[2]
    lit = colour * (0.3 + 0.7 * np.minimum(diffuse, 1.25))[..., None]
    half = LIGHT + np.array([0, 0, 1])
    half /= np.linalg.norm(half)
    facing = np.clip(normal @ half, 0, 1)
    # Broken up a little, as a reflection on a polished edge is.
    gloss = 0.8 * smooth(0.985, 0.999, facing) + 0.16 * smooth(0.9, 1, facing) * (1 - normal[..., 2]) * 6
    low = np.clip(normal @ np.array([0.35, 0.75, 0.56]), 0, 1)
    bounce = 0.2 * smooth(0.94, 1, low)
    return mix(lit, np.array([1.0, 0.99, 0.95]), gloss + bounce + sheen)


def maple(canvas, *stops):
    """Pale wood with long, quiet grain."""
    sway = canvas.noise(160, 60, 2)
    phase = (canvas.my + sway * 9) / 11
    rings = np.sin(phase * 2 * np.pi) * 0.5 + np.sin(phase * 5.2 * np.pi + sway * 3) * 0.3
    wood = 0.5 + 0.1 * rings + 0.09 * canvas.noise(90, 1.1, 3) + 0.06 * canvas.noise(40, 12, 3)
    return ramp(wood, *stops)


def sunburst(canvas, depth):
    """Amber in the middle, then red, then black at the edge."""
    wood = maple(canvas, (0.15, "#a8551a"), (0.45, "#cf7f2c"), (0.7, "#e29a45"), (0.95, "#f0b868"))
    edge = depth + canvas.noise(180, 120, 2) * 2.5
    red = 1 - smooth(20, 62, edge)
    wood = mix(wood, wood * np.array([0.72, 0.2, 0.12]), red)
    return mix(wood, rgb("#120c0c"), (1 - smooth(9, 33, edge)) ** 0.9)


def save(name, colour, alpha=None, quality=82):
    layers = [colour] if alpha is None else [colour, alpha[..., None]]
    pixels = (np.clip(np.concatenate(layers, -1), 0, 1) * 255 + random.random(colour.shape[:2])[..., None] * 0.9)
    path = OUT / f"{name}.webp"
    Image.fromarray(np.clip(pixels, 0, 255).astype(np.uint8)).save(path, quality=quality, method=6)
    print(path.name, colour.shape[1], "x", colour.shape[0], path.stat().st_size // 1024, "KB")


def box(left, top, right, bottom):
    return np.array([(left, top), (right, top), (right, bottom), (left, bottom)])


def circle(x, y, radius):
    turn = np.linspace(0, 2 * np.pi, 48)
    return np.stack([x + radius * np.cos(turn), y + radius * np.sin(turn)], -1)


def paint_body():
    canvas = Canvas(336, -176, 500, 352, 5)
    body = canvas.mask(outline("bodyOutline"))
    normal, depth = rounded(canvas, body, 15)
    # A soft window lies across the flat top.
    across = canvas.mx * 0.55 + canvas.my * 0.9 + canvas.noise(260, 200, 2) * 14
    sheen = 0.075 * smooth(300, 420, across) * (1 - smooth(430, 560, across)) + 0.035 * smooth(640, 760, across)
    colour = lacquered(canvas, sunburst(canvas, depth), normal, sheen)

    guard = canvas.mask(outline("pickguardOutline"))
    dark = 0.6 * canvas.shadow(guard, 1, 1.6, 1.3) * (1 - guard)
    for x in (507, 606):
        dark = np.maximum(dark, 0.7 * canvas.shadow(canvas.mask(box(x - 17, -42, x + 17, 42)), 1.4, 2.6, 2))
    dark = np.maximum(dark, 0.7 * canvas.shadow(canvas.mask(box(636, -38, 688, 38)), 1.4, 2.6, 2))
    dark = np.maximum(dark, 0.8 * canvas.shadow(canvas.mask(box(336, -28, 476, 29)), 1, 4.5, 3))
    dark = np.maximum(dark, 0.6 * canvas.shadow(canvas.mask(circle(796, -78, 15)), 1, 2, 2))

    plastic = np.broadcast_to(rgb("#f1ece0"), colour.shape) * (1 + 0.006 * canvas.noise(3, 3, 2))[..., None]
    guard_normal, guard_depth = rounded(canvas, guard, 2)
    plastic = lacquered(canvas, plastic, guard_normal, sheen * 0.8)
    # The bevel shows the black layer in the middle of the plastic.
    plastic = mix(plastic, rgb("#1a1614"), (1 - smooth(0.25, 0.45, abs(guard_depth - 0.8))) * 0.9)
    colour = mix(colour, plastic, guard)
    for x, y, radius in ((690, -108, 14), (735, -122, 14), (615, -85.5, 6)):
        dark = np.maximum(dark, 0.75 * canvas.shadow(canvas.mask(circle(x, y, radius)), 2, 3.6, 2.4))
    save("body", colour * (1 - dark)[..., None])


def paint_headstock():
    canvas = Canvas(-186, -50, 194, 100, 6)
    headstock = canvas.mask(outline("headstockOutline"))
    normal, depth = rounded(canvas, headstock, 5)
    across = canvas.mx * 0.7 + canvas.my
    sheen = 0.09 * smooth(-130, -95, across) * (1 - smooth(-90, -50, across))
    colour = lacquered(canvas, maple(canvas, (0.15, "#cfa56b"), (0.45, "#e3c08a"), (0.7, "#eed3a4"), (0.95, "#f7e4c0")), normal, sheen)
    dark = np.zeros(canvas.shape)
    posts = re.findall(r"\d: \{ x: (-?\d+), y: (-?\d+) \}", OUTLINES)
    for x, y in posts:
        dark = np.maximum(dark, 0.7 * canvas.shadow(canvas.mask(circle(float(x), float(y), 8)), 1, 1.9, 1.4))
    save("headstock", colour * (1 - dark)[..., None])


def paint_shadow():
    """What the guitar casts on the wall behind it."""
    canvas = Canvas(-192, -186, 1036, 372, 1)
    shape = np.maximum(canvas.mask(outline("bodyOutline")), canvas.mask(outline("headstockOutline")))
    shape = np.maximum(shape, canvas.mask(box(0, -22, 460, 23)))
    dark = 0.34 * canvas.shadow(shape, 8, 12, 7) + 0.22 * canvas.shadow(shape, 3, 5, 2.2)
    # Gone by the edge of the picture, where it would otherwise end in a line.
    edge = np.minimum.reduce([canvas.mx - canvas.x, canvas.x + 1036 - canvas.mx, canvas.my - canvas.y, canvas.y + 372 - canvas.my])
    dark *= smooth(0, 11, edge)
    save("shadow", np.zeros((*canvas.shape, 3)), dark)


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    paint_body()
    paint_headstock()
    paint_shadow()
