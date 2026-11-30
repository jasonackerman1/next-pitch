"""Removes a painted-in checkerboard (or white) background from a ChatGPT image.

ChatGPT sometimes draws the gray/white "transparent" pattern into the picture. The cast art has
a thick black outline all the way around, so flood-filling the light gray/white pixels from the
edges removes the background and stops at the outline. Usage:
    .venv/bin/python tools/remove_checker.py in.png out.png [--size 1024]
"""
import sys
from collections import deque

from PIL import Image


def is_bg(p):
    r, g, b = p[:3]
    return min(r, g, b) > 170 and max(r, g, b) - min(r, g, b) < 18


def main():
    src, dest = sys.argv[1], sys.argv[2]
    size = int(sys.argv[sys.argv.index('--size') + 1]) if '--size' in sys.argv else None
    im = Image.open(src).convert('RGBA')
    w, h = im.size
    px = im.load()
    seen = bytearray(w * h)
    q = deque()
    for x in range(w):
        q.append((x, 0)); q.append((x, h - 1))
    for y in range(h):
        q.append((0, y)); q.append((w - 1, y))
    cleared = 0
    while q:
        x, y = q.popleft()
        i = y * w + x
        if seen[i]:
            continue
        seen[i] = 1
        if not is_bg(px[x, y]):
            continue
        px[x, y] = (0, 0, 0, 0)
        cleared += 1
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx]:
                q.append((nx, ny))
    # Soften the 1px fringe left between the cleared area and the black outline.
    for y in range(h):
        for x in range(w):
            p = px[x, y]
            if p[3] and is_bg(p) and any(0 <= x + dx < w and 0 <= y + dy < h and px[x + dx, y + dy][3] == 0 for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                px[x, y] = (0, 0, 0, 0)
    if size:
        im = im.resize((size, size), Image.LANCZOS)
    im.save(dest)
    print(f'cleared {cleared} of {w * h} pixels → {dest} {im.size}')


if __name__ == '__main__':
    main()
