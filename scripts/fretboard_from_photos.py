"""Makes src/guitar/paint/fretboard.webp from photographs of a real rosewood fretboard.

    pip install numpy scipy pillow opencv-python-headless
    python3 scripts/fretboard_from_photos.py FOLDER_WITH_THE_PHOTOS

Alan took the photographs of his own guitar. They are not in the repository. Each one is laid flat
by its frets and edges, and then its strings, frets and dots are replaced by the wood beside them,
because the Virtual Guitar draws its own, which stay sharp at any zoom and move with the Player.
"""

import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, gaussian_filter1d

OUT = Path(__file__).resolve().parent.parent / "src/guitar/paint/fretboard.webp"
SCALE, LEFT, TOP, WIDTH, HEIGHT = 8, 0, -29, 480, 58

# The same measurements as src/guitar/geometry.ts.
SCALE_LENGTH = 648
fret_x = lambda fret: SCALE_LENGTH * (1 - 2 ** (-np.asarray(fret, float) / 12))
END = float(fret_x(22)) + 9
half_width = lambda x: 21.5 + 7 * np.asarray(x) / END

# The sharpest photograph of each stretch, roughly where its frets are along the middle, and two
# points on the upper and on the lower edge of its neck, found by eye.
PHOTOS = [
    ("8096", (0, 6), {1: 656, 2: 842, 3: 1030, 4: 1224, 5: 1420, 6: 1622, 7: 1818}, ((476, 628), (2012, 573)), ((464, 863), (2012, 940))),
    ("8088", (6, 14), {5: 266, 6: 438, 7: 613, 8: 789, 9: 958, 10: 1125, 11: 1288, 12: 1455, 13: 1612, 14: 1762, 15: 1901}, ((0, 578), (958, 550)), ((0, 885), (1901, 986))),
    ("8084", (14, 23), {9: 183, 10: 321, 11: 458, 12: 590, 13: 717, 14: 841, 15: 961, 16: 1080, 17: 1191, 18: 1303, 19: 1407, 20: 1511, 21: 1609, 22: 1706}, ((0, 604), (1470, 555)), ((0, 935), (1095, 987))),
]

# In pixels along the board, and millimetres from its middle.
DOTS = [(float(fret_x(fret - 1) + fret_x(fret)) / 2 * SCALE, y) for fret, y in [(fret, 0) for fret in (3, 5, 7, 9, 15, 17, 19, 21)] + [(12, -16.8), (12, 16.8)]]

# How dark and how warm the wood is once the light is even.
WOOD = np.array([0.315, 0.205, 0.155])


def robust_line(at, value, limit):
    """Fits value = a * at + b, ignoring what is far from it."""
    at, value = np.asarray(at, float), np.asarray(value, float)
    keep = np.abs(value - np.median(value)) < 200
    for _ in range(12):
        line = np.polyfit(at[keep], value[keep], 1)
        away = np.abs(np.polyval(line, at) - value)
        keep = away < max(limit, np.median(away[keep]) * 2.5)
    return line


def through(points):
    """The line through two points, as y for each x."""
    (x0, y0), (x1, y1) = points
    return np.array([(y1 - y0) / (x1 - x0), y0 - x0 * (y1 - y0) / (x1 - x0)])


def frets(light, upper, lower, guesses):
    """The line each fret follows across the neck, as x for each y."""
    lines = {}
    for fret, guess in guesses.items():
        top, bottom = np.polyval(upper, guess), np.polyval(lower, guess)
        at, value = [], []
        for y in np.linspace(top + 12, bottom - 12, 60).astype(int):
            row = gaussian_filter1d(light[y, guess - 45 : guess + 46], 3)
            row = row - np.median(row)
            if row.max() > 25:
                bright = np.where(row > row.max() * 0.5, row, 0)
                at.append(y), value.append(guess - 45 + (bright * np.arange(91)).sum() / bright.sum())
        lines[fret] = robust_line(at, value, 2)
    return lines


def flatten(name, folder, guesses, above, below):
    path = next(p for p in Path(folder).iterdir() if name in p.name)
    photo = np.asarray(Image.open(path).convert("RGB"), float)
    light = photo.mean(2)
    upper, lower = through(above), through(below)
    here, there = [], []
    for fret, line in frets(light, upper, lower, guesses).items():
        x = float(fret_x(fret))
        for edge, side in ((upper, -1), (lower, 1)):
            # Where x = a * y + b crosses y = c * x + d.
            y = (edge[0] * line[1] + edge[1]) / (1 - edge[0] * line[0])
            here.append((line[0] * y + line[1], y))
            there.append((x, side * float(half_width(x))))
    here, there = np.array(here), np.array(there)
    onto = (there - (LEFT, TOP)) * SCALE
    matrix, _ = cv2.findHomography(here, onto, 0)
    seen = cv2.perspectiveTransform(here[None], matrix)[0][:, 0].reshape(-1, 2).mean(1)
    exact = onto[::2, 0]
    print(name, "off by at most", (np.abs(seen - exact).max() / SCALE).round(2), "mm before moving each fret to its place")
    size = (WIDTH * SCALE, HEIGHT * SCALE)
    columns, rows = np.meshgrid(np.arange(size[0]), np.arange(size[1]))
    columns = columns + np.interp(columns, exact, seen - exact)
    back = np.linalg.inv(matrix)
    points = np.stack([columns, rows, np.ones_like(rows)], -1) @ back.T
    source = (points[..., :2] / points[..., 2:]).astype(np.float32)
    return cv2.remap(photo.astype(np.float32), source[..., 0], source[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def blend(a, b, amount):
    return a + (b - a) * np.clip(amount, 0, 1)[..., None]


def without_strings(wood, first, last):
    """Each string and its shadow become a mirror of the wood on both sides, which has the same grain."""
    wood = wood.copy()
    light = wood.mean(2)
    start = max(0, int(fret_x(first) * SCALE) - 60)
    stop = min(wood.shape[1], int(min(float(fret_x(min(last, 22))), END) * SCALE) + 60)
    places = [int(fret_x(fret) * SCALE) for fret in range(23)]
    clear = [x for x in range(start + 12, stop - 12, 8) if min(abs(x - place) for place in places) > 32]
    for string in range(6):
        found = []
        for x in clear:
            expected = ((string - 2.5) * (7 + 3.4 * x / SCALE / SCALE_LENGTH) - TOP) * SCALE
            top = int(expected) - 24
            profile = light[top : top + 49, x - 10 : x + 11].mean(1)
            found.append(top + int((profile - gaussian_filter1d(profile, 6)).argmax()))
        line = robust_line(clear, found, 2)
        reach = 11 if string < 3 else 14
        for x in range(start, wood.shape[1] if last > 22 else stop):
            y = int(round(np.polyval(line, x)))
            a, b = y - reach, y + reach + 3
            rows = np.arange(a, b + 1)
            part = (rows - a) / (b - a)
            part = part * part * (3 - 2 * part)
            upper = wood[np.maximum(2 * a - rows, 0), x]
            lower = wood[np.minimum(2 * b - rows, wood.shape[0] - 1), x]
            # Next to a dot, only the other side is wood.
            for dot, height in DOTS:
                across = (height - TOP) * SCALE - y
                if abs(x - dot) < 5 * SCALE and abs(across) < 7 * SCALE:
                    part = np.zeros_like(part) if across > 0 else np.ones_like(part)
            wood[a : b + 1, x] = blend(upper, lower, part)
    return wood


def without_dots(wood):
    """Covers the dots with the wood above and below them."""
    clear = wood.copy()
    for x, y in DOTS:
        reach = 4.1 * SCALE
        a, b = int((y - TOP) * SCALE - reach), int((y - TOP) * SCALE + reach)
        rows = np.arange(a, b + 1)
        columns = np.arange(int(x - 5 * SCALE), int(x + 5 * SCALE))
        part = (rows - a) / (b - a)
        part = part * part * (3 - 2 * part)
        upper = clear[np.maximum(2 * a - rows, 0)][:, columns]
        lower = clear[np.minimum(2 * b - rows, wood.shape[0] - 1)][:, columns]
        fill = blend(upper, lower, np.broadcast_to(part[:, None], upper.shape[:2]))
        soft = np.clip((5 * SCALE - np.abs(columns - x)) / 6, 0, 1)
        clear[a : b + 1, columns] = blend(clear[a : b + 1, columns], fill, np.broadcast_to(soft, upper.shape[:2]))
    return clear


def without_frets(wood):
    clear = wood.copy()
    for fret in range(1, 23):
        x = float(fret_x(fret)) * SCALE
        a, b = int(x - 20), int(x + 22)
        across = np.arange(a, b + 1)
        part = (across - a) / (b - a)
        part = part * part * (3 - 2 * part)
        left = clear[:, 2 * a - across]
        right = clear[:, np.minimum(2 * b - across, wood.shape[1] - 1)]
        if fret == 22:
            right = left
        clear[:, a : b + 1] = blend(left, right, np.broadcast_to(part, left.shape[:2]))
    return clear


def beyond_the_edges(wood):
    """Continues the wood past the edges, or the pale sheet there would count as its light."""
    wood = wood.copy()
    for x in range(wood.shape[1]):
        half = float(half_width(x / SCALE)) - 1.2
        a, b = int((-half - TOP) * SCALE), int((half - TOP) * SCALE)
        wood[:a, x] = wood[a : 2 * a, x][::-1]
        rest = wood.shape[0] - b
        wood[b:, x] = wood[b - rest : b, x][::-1]
    return wood


def evenly_lit(wood):
    """Takes out the light of each photograph, and keeps the grain and its slow changes of tone."""
    wood = np.clip(wood, 1, 255)
    light = np.stack([gaussian_filter(wood[..., c], (70, 150), mode="nearest") for c in range(3)], -1)
    return wood / light


if __name__ == "__main__":
    folder = sys.argv[1]
    board = np.zeros((HEIGHT * SCALE, WIDTH * SCALE, 3))
    fade = 5 * SCALE
    for name, (first, last), guesses, above, below in PHOTOS:
        flat = beyond_the_edges(flatten(name, folder, guesses, above, below))
        flat = beyond_the_edges(without_strings(flat, first, last))
        flat = without_frets(without_dots(flat))
        if last > 22:
            # The real board is rounded off here, and the Virtual Guitar's ends a little later.
            end = int(469 * SCALE)
            flat[:, end:] = flat[:, end - (flat.shape[1] - end) : end][:, ::-1]
        start = 0 if first == 0 else int(fret_x(first) * SCALE) - fade
        stop = board.shape[1] if last > 22 else int(fret_x(last) * SCALE) + fade
        even = evenly_lit(flat[:, start:stop])
        # Photographs from further away are softer, and hazier where the window shines on the wood.
        even = 1 + (even - 1) * min(0.13 / float(even[90:-90].mean(2).std()), 2.6)
        share = np.ones(stop - start)
        if first:
            share[: 2 * fade] = np.linspace(0, 1, 2 * fade)
        if last <= 22:
            share[-2 * fade :] = np.linspace(1, 0, 2 * fade)
        board[:, start:stop] += even * share[:, None]
    rows = (np.arange(board.shape[0]) / SCALE + TOP)[:, None, None]
    # The board is slightly round, so it catches the light a little above its middle.
    curve = np.exp(-(((rows + 8) / 17) ** 2))
    colour = np.clip(board, 0.25, 2) * WOOD * (0.8 + 0.3 * curve)
    Image.fromarray((np.clip(colour, 0, 1) * 255).astype(np.uint8)).save(OUT, quality=84, method=6)
    print(OUT.name, OUT.stat().st_size // 1024, "KB")
