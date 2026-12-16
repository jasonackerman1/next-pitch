"""Lines up a character's head images so they swap in the app without jumping.

ChatGPT redraws each face at its own zoom and position. This finds the navy helmet in each
image, scales and moves every face so its helmet's height and top-left corner match the talking head's helmet exactly,
and puts them all on the same canvas (with room for extras like a thumbs-up).
    .venv/bin/python tools/align_heads.py moonshot
    .venv/bin/python tools/align_heads.py rally --anchor fur
--anchor fur lines faces up from the top of the cap to the bottom of the red fur instead of by the
navy cap: use it when tears, sweat drops or dark outlines read as navy and throw the helmet box off (Rally).
--anchor green does the same from the top to the bottom of the green fur (Moss).
--anchor crust: top of the cap to the bottom of the pretzel crust (Stretch).
--anchor seed: top of the cap to the bottom of the cream shell stripes (Sunny).
Reads _brand/art/cast/<name>-head-*.png, writes _brand/art/cast/aligned/<name>-head-*.png.
"""
import glob
import os
import sys

from PIL import Image

CAST = os.path.join(os.path.dirname(__file__), '..', '_brand', 'art', 'cast')
CANVAS = 1200  # square; the reference head is placed with room around it
REF_SIZE = 900  # the talking head's helmet+waffle height on the canvas


def helmet_box(im):
    """Bounding box of the navy helmet (dark blue pixels)."""
    w, h = im.size
    px = im.load()
    xs, ys = [], []
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            r, g, b, a = px[x, y]
            if a > 200 and b > 50 and b > r + 25 and b > g + 10 and r < 90 and g < 120:  # navy, not a light-blue sweat drop
                xs.append(x)
                ys.append(y)
    return min(xs), min(ys), max(xs), max(ys)


def is_navy(p):
    r, g, b, a = p
    return a > 200 and b > 50 and b > r + 25 and b > g + 10 and r < 90 and g < 120


def fur_box(im):
    """Top of the cap down to the bottom of the red fur. Skips white gloves and blue drops,
    which ChatGPT adds on some faces and which would throw a navy-based box off."""
    w, h = im.size
    px = im.load()
    top = im.getchannel('A').getbbox()[1]
    xs, ys = [], []
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            r, g, b, a = px[x, y]
            if a > 200 and r > 170 and g < 90 and b < 90:  # red fur / red cap parts
                xs.append(x)
                ys.append(y)
    return min(xs), top, max(xs), max(ys)


def green_box(im):
    """Top to bottom of the green fur (Moss). His tears and sweat drops have dark outlines that
    read as navy, so the cap box would throw the scale off."""
    w, h = im.size
    px = im.load()
    xs, ys = [], []
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            r, g, b, a = px[x, y]
            if a > 200 and g > 130 and r < 140 and b < 90:  # grass-green fur
                xs.append(x)
                ys.append(y)
    return min(xs), min(ys), max(xs), max(ys)


def crust_box(im):
    """Top of the cap down to the bottom of the golden-brown pretzel crust (Stretch). His tears
    and sweat drops read as navy, and white gloves and salt are skipped."""
    w, h = im.size
    px = im.load()
    top = im.getchannel('A').getbbox()[1]
    xs, ys = [], []
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            r, g, b, a = px[x, y]
            if a > 200 and r > 170 and 90 < g < 190 and b < 90:  # golden-brown crust
                xs.append(x)
                ys.append(y)
    return min(xs), top, max(xs), max(ys)


def seed_box(im):
    """Top of the cap down to the bottom of the cream shell stripes (Sunny). Her tears and
    sweat drops read as navy; white gloves are skipped (cream has much less blue than red)."""
    w, h = im.size
    px = im.load()
    top = im.getchannel('A').getbbox()[1]
    xs, ys = [], []
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            r, g, b, a = px[x, y]
            if a > 200 and r > 200 and g > 170 and b < r - 35:  # cream stripes
                xs.append(x)
                ys.append(y)
    return min(xs), top, max(xs), max(ys)


ANCHORS = {'helmet': helmet_box, 'fur': fur_box, 'green': green_box, 'crust': crust_box, 'seed': seed_box}


def main():
    name = sys.argv[1]
    anchor = ANCHORS[sys.argv[sys.argv.index('--anchor') + 1]] if '--anchor' in sys.argv else helmet_box
    ref_path = os.path.join(CAST, f'{name}-head-talk.png')
    ref = Image.open(ref_path).convert('RGBA')
    rbox = anchor(ref)
    rbbox = ref.getchannel('A').getbbox()
    k = REF_SIZE / (rbbox[3] - rbbox[1])  # scale the reference so its whole head is REF_SIZE tall
    # Where the reference's helmet lands on the canvas (head centered).
    ox = (CANVAS - (rbbox[2] - rbbox[0]) * k) / 2 - rbbox[0] * k
    oy = (CANVAS - (rbbox[3] - rbbox[1]) * k) / 2 - rbbox[1] * k
    target = [rbox[0] * k + ox, rbox[1] * k + oy, rbox[2] * k + ox, rbox[3] * k + oy]
    out_dir = os.path.join(CAST, 'aligned')
    os.makedirs(out_dir, exist_ok=True)
    for path in sorted(glob.glob(os.path.join(CAST, f'{name}-head-*.png'))):
        im = Image.open(path).convert('RGBA')
        box = anchor(im)
        # Height only: ChatGPT keeps the helmet's height steady but sometimes stretches the brim.
        s = (target[3] - target[1]) / (box[3] - box[1])
        scaled = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        canvas = Image.new('RGBA', (CANVAS, CANVAS), (0, 0, 0, 0))
        canvas.alpha_composite(scaled, (round(target[0] - box[0] * s), round(target[1] - box[1] * s)))
        dest = os.path.join(out_dir, os.path.basename(path))
        canvas.save(dest)
        print(f'{os.path.basename(path)}: scale {s:.3f}, helmet box {box}')


if __name__ == '__main__':
    main()
