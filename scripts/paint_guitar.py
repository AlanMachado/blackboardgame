"""Paints the materials of the Virtual Guitar into src/guitar/paint.

Run it again after changing an outline in src/guitar/outlines.ts:
    pip install numpy scipy pillow && python3 scripts/paint_guitar.py

Everything is made up from noise and light, so there is no photograph to credit. Hardware,
strings and every edge are drawn in SVG on top, and stay sharp at any zoom.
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


def stained_maple(canvas, depth, burst):
    """Flamed maple under a green-blue stain that darkens towards the edge."""
    sway = canvas.noise(120, 90, 2)
    grain = canvas.noise(80, 1.0, 3) * 0.55 + canvas.noise(190, 9, 3) * 0.7
    phase = (canvas.mx + canvas.my * 0.22 + sway * 16) / 13 + canvas.noise(55, 60, 3) * 1.1
    ripple = np.sin(phase * 2 * np.pi) + 0.45 * np.sin(phase * 4.6 * np.pi + sway * 5)
    presence = np.clip(0.45 + 0.55 * canvas.noise(70, 40, 3), 0.08, 1)
    flame = canvas.blur(ripple * presence, 0.6)
    wood = 0.52 + 0.12 * flame + 0.085 * grain + 0.035 * canvas.noise(1.6, 0.5, 2)
    stain = ramp(wood, (0.1, "#0c4446"), (0.4, "#1c7a77"), (0.62, "#349f97"), (0.95, "#7fd0bf"))
    edge = 1 - smooth(0, burst, depth + sway * burst * 0.06)
    return mix(stain, stain * 0.12 + rgb("#04191c") * 0.75, edge**1.35 * 0.94)


def tortoiseshell(canvas):
    """Warm plastic with dark clouds at two depths."""
    clouds = canvas.noise(20, 13, 5, 0.5)
    deeper = canvas.noise(28, 17, 5, 0.5)
    shell = ramp(deeper, (-0.9, "#4e160b"), (0, "#7c2b14"), (0.9, "#b0542a"))
    shell = mix(shell, rgb("#3a100a"), smooth(0.05, 0.55, clouds) * 0.9)
    return mix(shell, rgb("#170605"), smooth(0.5, 0.95, clouds) * 0.85)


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
    colour = lacquered(canvas, stained_maple(canvas, depth, 62), normal, sheen)

    guard = canvas.mask(outline("pickguardOutline"))
    dark = 0.6 * canvas.shadow(guard, 1, 1.6, 1.3) * (1 - guard)
    for x in (507, 606):
        dark = np.maximum(dark, 0.7 * canvas.shadow(canvas.mask(box(x - 17, -42, x + 17, 42)), 1.4, 2.6, 2))
    dark = np.maximum(dark, 0.7 * canvas.shadow(canvas.mask(box(636, -38, 688, 38)), 1.4, 2.6, 2))
    dark = np.maximum(dark, 0.8 * canvas.shadow(canvas.mask(box(336, -28, 476, 29)), 1, 4.5, 3))
    dark = np.maximum(dark, 0.6 * canvas.shadow(canvas.mask(circle(796, -78, 15)), 1, 2, 2))

    plastic = tortoiseshell(canvas)
    guard_normal, guard_depth = rounded(canvas, guard, 2)
    plastic = lacquered(canvas, plastic, guard_normal, sheen * 1.7 + 0.03)
    # The bevel shows the pale layers of the plastic.
    plastic = mix(plastic, rgb("#efe3c6"), (1 - smooth(1.0, 1.35, guard_depth)) * 0.95)
    plastic = mix(plastic, rgb("#1a1210"), (1 - smooth(0.35, 0.6, abs(guard_depth - 1.0))) * 0.6)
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
    colour = lacquered(canvas, stained_maple(canvas, depth, 20), normal, sheen)
    dark = np.zeros(canvas.shape)
    posts = re.findall(r"\d: \{ x: (-?\d+), y: (-?\d+) \}", OUTLINES)
    for x, y in posts:
        dark = np.maximum(dark, 0.7 * canvas.shadow(canvas.mask(circle(float(x), float(y), 8)), 1, 1.9, 1.4))
    save("headstock", colour * (1 - dark)[..., None])


def paint_fretboard():
    canvas = Canvas(0, -29, 480, 58, 8)
    figure = canvas.noise(210, 9, 4) * 0.75 + canvas.noise(90, 2.2, 3) * 0.4
    fine = canvas.noise(26, 0.32, 2)
    pores = smooth(0.95, 1.5, canvas.noise(7, 0.22, 1)) * (0.5 + 0.5 * smooth(-0.4, 0.5, canvas.noise(60, 5, 2)))
    tone = 0.47 + 0.27 * figure + 0.11 * fine
    colour = ramp(tone, (0, "#22110d"), (0.35, "#3b1e15"), (0.6, "#55301f"), (0.85, "#70452c"), (1.1, "#8a5a38"))
    colour = mix(colour, rgb("#150907"), pores * 0.75)
    # The board is slightly round, so it catches the light a little above its middle.
    curve = np.exp(-(((canvas.my + 9) / 15) ** 2))
    colour = colour * (0.66 + 0.42 * curve)[..., None]
    save("fretboard", mix(colour, np.ones(3), 0.03 * curve), quality=78)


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
    paint_fretboard()
    paint_shadow()
