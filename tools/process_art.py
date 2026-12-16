"""Resize Jay's finished brand art (_brand/art/, local only) into the app's img/ (WebP: a quarter of the PNG size, same look) and icons/ (PNG, which iOS needs).

Heads keep their full square canvas (they were all drawn on one blank base, so they line up
exactly; trimming them one by one would break that). Run again whenever art is redone:
    python3 tools/process_art.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / '_brand' / 'art'

def save(img, dest, size=None, height=None, trim=False):
    img = img.convert('RGBA')
    if trim:
        img = img.crop(img.getbbox())
    if size:
        img = img.resize((size, size), Image.LANCZOS)
    if height:
        img = img.resize((round(img.width * height / img.height), height), Image.LANCZOS)
    dest = dest.with_suffix('.webp')
    dest.parent.mkdir(parents=True, exist_ok=True)
    img.save(dest, quality=90, method=6)
    print(f'{dest.relative_to(ROOT)}  {img.size}  {dest.stat().st_size // 1024} KB')

HEADS = ['happy', 'excited', 'laughing', 'wink', 'cool', 'surprised', 'gameface', 'determined', 'thinking']
POSES = ['batting', 'coaching', 'fielding', 'running', 'throwing', 'primary', 'celebrate', 'thumbsup']
BADGES = ['rookie', 'streak', 'headsup', 'stealer', 'goldglove', 'rulebook', 'thinker', 'iqmaster']

for h in HEADS:
    save(Image.open(SRC / f'head-{h}.png'), ROOT / 'img/skip' / f'head-{h}.png', size=300)
# Small runner/fielder figure on the field diagram.
save(Image.open(SRC / 'head-happy.png'), ROOT / 'img/skip/head-mini.png', size=96)
for p in POSES:
    save(Image.open(SRC / f'pose-{p}.png'), ROOT / 'img/skip' / f'pose-{p}.png', height=460)
for b in BADGES:
    save(Image.open(SRC / f'badge-{b}.png'), ROOT / 'img/badges' / f'{b}.png', size=200, trim=True)
save(Image.open(SRC / 'reward-glove.png'), ROOT / 'img/reward-glove.png', size=240, trim=True)
save(Image.open(SRC / 'logo.png'), ROOT / 'img/logo.png', height=300, trim=True)

icon = Image.open(SRC / 'app-icon.png').convert('RGB')
for s in (180, 192, 512):
    out = ROOT / 'icons' / f'icon-{s}.png'
    icon.resize((s, s), Image.LANCZOS).save(out, optimize=True)
    print(f'icons/icon-{s}.png  {out.stat().st_size // 1024} KB')

# The cast: each character's four faces, already lined up by tools/align_heads.py <name>
# (_brand/art/cast/aligned/), so they keep their full square canvas like Skip's.
# ZOOM crops in on tall, thin heads (Frank's hot dog) so they don't look small next to round ones.
CAST = ['bomber', 'rally', 'moss', 'frank', 'pop', 'stretch', 'sunny']
ZOOM = {'frank': 1.25, 'pop': 1.1, 'stretch': 1.1, 'sunny': 1.15}
for who in CAST:
    for face in ['talk', 'right', 'laugh', 'oops']:
        img = Image.open(SRC / 'cast' / 'aligned' / f'{who}-head-{face}.png')
        if who in ZOOM:
            half = img.width / ZOOM[who] / 2
            c = img.width / 2
            img = img.crop((round(c - half), round(c - half), round(c + half), round(c + half)))
        save(img, ROOT / 'img/cast' / who / f'head-{face}.png', size=300)

# Player cards (js/cards.js). A character's card shows its full stadium scene
# (_brand/art/cast/<id>-card.png) once drawn; until then, its full-body pose or model on the
# chrome card. After adding a scene, put the id in HAS_SCENE in js/cards.js.
CARD_STANDINS = {
    'sunny': 'sunny-model', 'bomber': 'bomber-model', 'moss': 'moss-model', 'stretch': 'stretch-model',
    'pop': 'pop-model', 'rally': 'rally-pose', 'frank': 'frank-pose',
}
for who, src in CARD_STANDINS.items():
    save(Image.open(SRC / 'cast' / f'{src}.png'), ROOT / 'img/cards' / f'{who}-pose.png', height=560, trim=True)
for who in [*CARD_STANDINS, 'skip']:
    # Skip's art lives in _brand/art/, the cast's in _brand/art/cast/.
    scene = SRC / 'skip-card.png' if who == 'skip' else SRC / 'cast' / f'{who}-card.png'
    if scene.exists():
        img = Image.open(scene).convert('RGB')
        img = img.resize((520, round(img.height * 520 / img.width)), Image.LANCZOS)
        dest = ROOT / 'img/cards' / f'{who}.webp'
        img.save(dest, quality=85, method=6)
        print(f'{dest.relative_to(ROOT)}  {img.size}  {dest.stat().st_size // 1024} KB')
