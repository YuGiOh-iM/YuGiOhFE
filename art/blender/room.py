"""방과 가구를 만들고 빛까지 구워 room.glb로 내보낸다.

python art/blender/room.py --look 그림.png   눈으로 확인할 그림만
python art/blender/room.py --bake 폴더       빛 굽기와 내보내기
"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))

import bpy  # noqa: E402
from kit import *  # noqa: E402, F403
from mathutils import Vector  # noqa: E402

# 방 구석. 뒷벽은 +x로, 왼쪽 벽은 -y로 뻗는다. 트리는 원점에 선다.
X0, Y0 = -7.2, 7.0
HIGH = 9.3
CREAM, WALL, WOOD, DARK = "#efe0c8", "#c9985e", "#8d4f28", "#5b2f18"
RED, GREEN, GOLD = "#9c1021", "#17573f", "#d9a03c"
PINE = "#1f5a3a"

shell, floor, things, flames, boards_on_wall = [], [], [], [], []


def wall(length):
    """x는 구석에서부터의 거리, y=0이 벽면이고 방은 -y쪽"""
    parts = [
        box(length, 0.2, HIGH, WALL, "plaster", (length / 2, 0.1, 0), bevel=0),
        box(length, 0.07, 2.4, CREAM, "paint", (length / 2, -0.03, 0), bevel=0),
        box(length, 0.17, 0.46, CREAM, "paint", (length / 2, -0.08, 0), bevel=0.05),
        box(length, 0.1, 0.1, CREAM, "paint", (length / 2, -0.12, 0.46), bevel=0.04),
        box(length, 0.2, 0.1, CREAM, "paint", (length / 2, -0.09, 2.42), bevel=0.04),
        box(length, 0.12, 0.14, CREAM, "paint", (length / 2, -0.06, 2.28), bevel=0.04),
        box(length, 0.5, 0.16, CREAM, "paint", (length / 2, -0.2, HIGH - 0.16), bevel=0.05),
        box(length, 0.32, 0.2, CREAM, "paint", (length / 2, -0.12, HIGH - 0.36), bevel=0.08),
        box(length, 0.14, 0.16, CREAM, "paint", (length / 2, -0.05, HIGH - 0.54), bevel=0.05),
    ]
    x = 0.35
    while x < length - 1.6:
        w = 1.5
        for bx, bz, bw, bh in ((x + w / 2, 0.75, w, 0.07), (x + w / 2, 2.0, w, 0.07), (x, 0.75, 0.07, 1.32), (x + w, 0.75, 0.07, 1.32)):
            parts.append(box(bw, 0.07, bh, CREAM, "paint", (bx, -0.08, bz), bevel=0.025))
        x += w + 0.35
    return parts


def leafy(points, radius, count, color=PINE, long=0.34):
    """점들을 따라 솔잎 뭉치를 두른다."""
    bm = bmesh.new()
    points = [Vector(p) for p in points]
    for _ in range(count):
        t = rng.random() * (len(points) - 1)
        i = min(int(t), len(points) - 2)
        at = points[i].lerp(points[i + 1], t - i)
        along = (points[i + 1] - points[i]).normalized()
        out = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized()
        aim = (out + along * rng.uniform(0.2, 0.9)).normalized()
        root = at + out * radius * 0.25
        size = long * rng.uniform(0.7, 1.2)
        side = aim.cross(out).normalized() if abs(aim.dot(out)) < 0.99 else Vector((1, 0, 0))
        w = size * 0.13
        a, b = bm.verts.new(root - side * w * 0.5), bm.verts.new(root + side * w * 0.5)
        c, d = bm.verts.new(root + aim * size * 0.55 + side * w), bm.verts.new(root + aim * size * 0.55 - side * w)
        e = bm.verts.new(root + aim * size)
        bm.faces.new((a, b, c, d))
        bm.faces.new((d, c, e))
    made = finish(bm, color, "wool", smooth=180)
    layer = made.data.color_attributes["paint"]
    for poly in made.data.polygons:
        k = 0.65 + 0.8 * ((poly.index // 2 * 7919) % 100) / 100
        for loop in poly.loop_indices:
            r, g, b, _ = layer.data[loop].color
            layer.data[loop].color = (r * k, g * k, b * k, 1)
    return made


def bow(size, color, at, turn=(0, 0, 0)):
    parts = []
    for side in (-1, 1):
        loop = [(side * size * (0.05 + 0.62 * math.sin(math.pi * t) ** 0.8 * (1 if t < 0.5 else 0.96)), 0, size * 0.42 * math.sin(math.tau * t)) for t in [i / 14 for i in range(15)]]
        parts.append(ribbon(loop, size * 0.3, color))
        tail = [(side * size * 0.45 * t, -size * 0.06 * t, -size * 0.75 * t) for t in [i / 6 for i in range(7)]]
        parts.append(ribbon(tail, size * 0.24, color))
    parts.append(ball(size * 0.15, color, "cloth", (0, 0, 0), (1, 1.2, 0.9), detail=12))
    for part in parts:
        part.matrix_basis = Matrix.Translation(at) @ Euler(turn).to_matrix().to_4x4() @ part.matrix_basis
    return parts


def ribbon(points, width, color):
    """y쪽으로 폭이 있는 띠"""
    n = len(points) - 1

    def shape(u, v):
        k = v * n
        i = min(int(k), n - 1)
        p = Vector(points[i]).lerp(Vector(points[i + 1]), k - i)
        return p + Vector((0, (u - 0.5) * width, 0))

    return sheet(0, 0, 3, n * 2, shape, color, "cloth", thick=0.018)


def window(night, half):
    w, h = 3.1, 4.7
    parts = []
    white = "#f6ecd9"
    for x in (-w / 2 - 0.12, w / 2 + 0.12):
        parts.append(box(0.3, 0.3, h + 0.5, white, "paint", (x, -0.1, -h / 2 - 0.25), bevel=0.05))
    parts.append(box(w + 0.9, 0.42, 0.24, white, "paint", (0, -0.14, h / 2 + 0.1), bevel=0.06))
    parts.append(box(w + 0.6, 0.34, 0.16, white, "paint", (0, -0.1, h / 2 - 0.02), bevel=0.05))
    parts.append(box(w + 1, 0.8, 0.14, white, "paint", (0, -0.28, -h / 2 - 0.2), bevel=0.05))
    parts.append(box(w + 0.6, 0.26, 0.3, white, "paint", (0, -0.1, -h / 2 - 0.5), bevel=0.05))
    parts.append(box(0.13, 0.16, h, white, "paint", (0, -0.06, -h / 2), bevel=0.03))
    for z in (-0.75, 0.9):
        parts.append(box(w, 0.14, 0.11, white, "paint", (0, -0.06, z), bevel=0.03))
    # 칸마다 아래 모서리에 쌓인 눈
    for x0 in (-w / 2, 0.06):
        for z0, big in ((-h / 2, 1), (-0.64, 0.6), (1.01, 0.5)):
            wide = w / 2 - 0.06

            def drift(u, v, x0=x0, z0=z0, big=big, wide=wide):
                side = u if x0 < 0 else 1 - u
                top = big * (0.09 + 0.34 * (1 - side) ** 2.6 + 0.02 * math.sin(u * 19))
                return (x0 + u * wide, -0.05 - 0.07 * math.sin(math.pi * v), z0 + v * top)

            parts.append(sheet(0, 0, 14, 5, drift, "#f2f6ff", "paint", thick=0))
    pane = sheet(0, 0, 1, 1, lambda u, v: ((u - 0.5) * w, -0.012, (v - 0.5) * h), "#ffffff", night, thick=0)
    view = pane.data.uv_layers.new(name="view")
    for loop in pane.data.loops:
        x, _, z = pane.data.vertices[loop.vertex_index].co
        view.data[loop.index].uv = ((x / w + 0.5 + half) / 2, z / h + 0.5)
    # 양쪽으로 묶은 커튼
    for side in (-1, 1):

        def cloth(u, v, side=side):
            z = h / 2 + 0.62 - v * (h + 1.75)
            tied = math.exp(-((z + 0.75) ** 2) / 0.9)
            low = max(0, -z - 0.75) / 2.4
            wide = 1.35 * (1 - 0.62 * tied) * (1 - 0.12 * low)
            x = w / 2 + 0.72 + (u - 0.5) * wide + 0.3 * tied
            fold = math.sin(u * 8.5 * math.pi + math.sin(v * 3) * 0.7) * (0.12 - 0.06 * tied) + 0.03 * math.sin(u * 40 + v * 9)
            return (side * x, -0.4 - fold - 0.06 * tied, z)

        parts.append(sheet(0, 0, 90, 34, cloth, RED, "cloth", thick=0.03))
        ring = [(side * (w / 2 + 1.02) + math.cos(a) * 0.36, -0.42 + math.sin(a) * 0.23, -0.75 + 0.1 * math.cos(a) * side) for a in [i / 20 * math.tau for i in range(20)]]
        parts.append(pipe(ring, 0.055, GOLD, "cloth", closed=True))
        parts += [
            pipe([(side * (w / 2 + 0.8), -0.72, -0.78), (side * (w / 2 + 0.79), -0.76, -1.15)], lambda t: 0.03 + 0.05 * t, GOLD, "cloth"),
            ball(0.12, GOLD, "paint", (side * (w / 2 + 1.75), -0.42, h / 2 + 0.72)),
        ]
        for i in range(6):
            x = w / 2 + 0.12 + i * 0.24
            hoop = [(side * x, -0.42 + math.cos(a) * 0.095, h / 2 + 0.7 + math.sin(a) * 0.095) for a in [j / 12 * math.tau for j in range(12)]]
            parts.append(pipe(hoop, 0.018, GOLD, "paint", closed=True, sides=6))
    parts.append(pipe([(-w / 2 - 1.7, -0.42, h / 2 + 0.72), (w / 2 + 1.7, -0.42, h / 2 + 0.72)], 0.055, "#8a5a1e", "paint", sides=14))
    return parts, pane


def wreath(size):
    ring = [(math.cos(a) * size, 0, math.sin(a) * size) for a in [i / 40 * math.tau for i in range(41)]]
    parts = [leafy(ring, 0.18, 900, long=0.3 * size + 0.08)]
    for i in range(14):
        a = i / 14 * math.tau + 0.2
        parts.append(ball(0.055, "#c01526", "paint", (math.cos(a) * size * rng.uniform(0.9, 1.1), -0.16, math.sin(a) * size * rng.uniform(0.9, 1.1)), detail=10))
    return parts + bow(size * 0.62, RED, (0, -0.24, -size))


def bookshelf(w=2.9, h=4.0, decor=0):
    parts = []
    d = 0.95
    for x in (-w / 2, w / 2):
        parts.append(box(0.14, d, h, WOOD, "wood-z", (x, -d / 2, 0), bevel=0.03))
    parts.append(box(w + 0.42, d + 0.18, 0.15, WOOD, "wood-x", (0, -d / 2 - 0.03, h), bevel=0.05))
    parts.append(box(w + 0.28, d + 0.1, 0.1, WOOD, "wood-x", (0, -d / 2 - 0.02, h - 0.1), bevel=0.04))
    parts.append(box(w + 0.24, d + 0.08, 0.3, WOOD, "wood-x", (0, -d / 2 - 0.02, 0), bevel=0.04))
    parts.append(box(w, 0.06, h, DARK, "wood-z", (0, -0.03, 0), bevel=0))
    covers = ["#8f1020", "#17573f", "#c98a2b", "#e4d2b2", "#1f5f73", "#6e2434", "#d8c6a0", "#3a4d6b", "#a34a28"]
    rows = [0.3, 1.55, 2.8]
    for row, z in enumerate(rows):
        if row:
            parts.append(box(w - 0.1, d - 0.08, 0.1, WOOD, "wood-x", (0, -d / 2, z - 0.1), bevel=0.02))
        x = -w / 2 + 0.12
        gap = (row + decor) % 3
        while x < w / 2 - 0.26:
            if gap == 0 and -0.25 < x < 0.55:
                x = 0.62
                continue
            if gap == 1 and x > 0.55:
                break
            thick = rng.uniform(0.1, 0.23)
            tall = rng.uniform(0.66, 1.0)
            deep = rng.uniform(0.55, 0.7)
            lean = 0.16 if rng.random() > 0.93 else 0
            color = rng.choice(covers)
            y = -d + 0.1 + deep / 2
            parts.append(box(thick * 0.95, deep, tall, color, "cloth", (x + thick / 2 + lean * 0.4, y, z), (0, lean, 0), bevel=0.022))
            if rng.random() > 0.35:
                for band in (0.16, 0.82):
                    parts.append(box(thick * 0.97, 0.02, 0.035, GOLD, "paint", (x + thick / 2 + lean * 0.4, y - deep / 2, z + tall * band), (0, lean, 0), bevel=0))
            x += thick + lean * 0.8
    return parts, rows


def plant(at, size=1.0):
    pot = lathe([(0, 0), (0.26, 0), (0.3, 0.05), (0.34, 0.42), (0.39, 0.44), (0.39, 0.54), (0.33, 0.54), (0.31, 0.47), (0, 0.47)], "#efe3d0", "stone", wobble=None)
    parts = [pot]
    for i in range(26):
        a = i * 2.4
        long = rng.uniform(0.55, 1.0)
        tilt = rng.uniform(0.25, 1.05)
        width = 0.13 * rng.uniform(0.8, 1.2)
        out = Vector((math.cos(a), math.sin(a), 0))
        side = Vector((-math.sin(a), math.cos(a), 0))

        def leaf(u, v, out=out, side=side, long=long, tilt=tilt, width=width):
            bend = tilt * (0.3 + v)
            p = out * (math.sin(bend) * v * long) + Vector((0, 0, 0.45 + math.cos(bend) * v * long))
            wide = width * math.sin(math.pi * min(1, v * 0.96 + 0.04)) ** 0.7
            return p + side * (u - 0.5) * 2 * wide + Vector((0, 0, abs(u - 0.5) * wide * 0.8))

        parts.append(sheet(0, 0, 4, 9, leaf, rng.choice(["#2f7a48", "#25693d", "#3f8f55"]), "paint", thick=0.008))
    return group(parts, at, size=size)


def fireplace():
    parts = []
    bricks = ["#a34731", "#b35338", "#94402c", "#bb6144", "#8a3a2a", "#ad5a41"]
    mortar = "#cdb596"
    parts.append(box(1.02, 1.1, 3.4, mortar, "stone", (-1.52, -0.55, 0), bevel=0))
    parts.append(box(1.02, 1.1, 3.4, mortar, "stone", (1.52, -0.55, 0), bevel=0))
    parts.append(box(4.06, 1.1, 0.98, mortar, "stone", (0, -0.55, 2.62), bevel=0))
    parts.append(box(2.1, 0.1, 2.8, "#2a1713", "stone", (0, -0.05, 0), bevel=0))
    for x in (-1.02, 1.02):
        parts.append(box(0.06, 1.0, 2.8, "#3a201a", "stone", (x, -0.52, 0), bevel=0))
    long, high = 0.5, 0.215

    def brick(x0, x1, z, y=-1.1, side=0):
        w = x1 - x0 - 0.035
        if w < 0.05:
            return
        jut = rng.uniform(0, 0.035)
        color = rng.choice(bricks)
        if side:
            parts.append(box(0.1, w, high - 0.035, color, "stone", (side * (2.02 + jut * 0.5), -(x0 + x1) / 2, z + 0.017), bevel=0.02))
        else:
            parts.append(box(w, 0.1, high - 0.035, color, "stone", ((x0 + x1) / 2, y - jut, z + 0.017), bevel=0.02))

    for row in range(16):
        z = 0.12 + row * high
        shift = long / 2 * (row % 2)
        for span in ([(-2.03, -1.01), (1.01, 2.03)] if z < 2.55 else [(-2.03, 2.03)]):
            x = span[0] - shift
            while x < span[1]:
                brick(max(x, span[0]), min(x + long, span[1]), z)
                x += long
        for side in (-1, 1):
            x = -shift
            while x < 1.1:
                brick(max(x, 0), min(x + long, 1.1), z, side=side)
                x += long
    # 아궁이 위의 아치 벽돌
    for i in range(11):
        t = (i - 5) / 5
        parts.append(box(0.18, 0.14, 0.42, rng.choice(bricks), "stone", (t * 1.0, -1.17, 2.33 + 0.12 * (1 - t * t)), (0, t * 0.24, 0), bevel=0.03))
    parts.append(box(4.9, 1.55, 0.16, "#7b4323", "wood-x", (0, -0.75, 3.66), bevel=0.05))
    parts.append(box(4.6, 1.35, 0.14, "#7b4323", "wood-x", (0, -0.68, 3.52), bevel=0.05))
    parts.append(box(4.9, 2.0, 0.2, "#cbb79c", "stone", (0, -1.0, 0), bevel=0.06))
    # 장작과 받침
    for x in (-0.55, 0.55):
        parts.append(pipe([(x, -0.3, 0.36), (x, -1.0, 0.36), (x, -1.08, 0.62)], 0.035, "#2a2422", "paint"))
    for x, y, z, turn, long in ((-0.1, -0.5, 0.5, 0.1, 1.5), (0.1, -0.8, 0.5, -0.12, 1.45), (0.02, -0.64, 0.74, 0.3, 1.3)):
        c, s = math.cos(turn) * long / 2, math.sin(turn) * long / 2
        parts.append(pipe([(x - c, y - s, z), (x, y, z + 0.02), (x + c, y + s, z)], 0.14, "#5a3520", "wood-x", sides=12))
        for k in (-1, 1):
            parts.append(ball(0.125, "#c99a63", "paint", (x + k * c, y + k * s, z), (0.2, 1, 1), (0, 0, turn), 14))
    # 양말
    for x, color, turn in ((-1.4, RED, 0.06), (-0.45, GREEN, -0.05), (0.5, "#e8dcc4", 0.05), (1.42, RED, -0.04)):
        foot = [(0, 0, 0), (0, 0, -0.5), (0.02, 0, -0.78), (0.14, 0, -0.98), (0.4, 0, -1.02), (0.5, 0, -1.0)]
        knit = pipe(foot, lambda t: 0.2 if t < 0.55 else 0.2 - 0.05 * (t - 0.55) / 0.45, color, "wool", sides=18)
        toe = ball(0.155, "#efe3d0" if color != "#e8dcc4" else RED, "wool", (0.5, 0, -1.0), (0.9, 1, 1), detail=18)
        heel = ball(0.17, "#efe3d0" if color != "#e8dcc4" else RED, "wool", (0.0, 0, -0.9), (0.85, 0.95, 0.95), detail=18)
        cuff = lathe([(0.2, -0.13), (0.255, -0.12), (0.275, 0), (0.255, 0.12), (0.2, 0.13)], "#f7f0e2" if color != "#e8dcc4" else RED, "wool", steps=20, smooth=180)
        hook = pipe([(0, 0, 0.1), (0, -0.02, 0.24), (0, 0.05, 0.3)], 0.018, GOLD, sides=6)
        parts += group([knit, toe, heel, cuff, hook], (x, -1.42, 3.36), turn, 0.82)
    # 선반을 두른 솔가지
    swag = [(-2.35 + 4.7 * t, -1.36, 3.86 - 0.09 * abs(math.sin(t * math.pi * 4))) for t in [i / 40 for i in range(41)]]
    parts.append(leafy(swag, 0.2, 2300, long=0.32))
    for i in range(22):
        p = swag[2 + i * 36 // 22]
        parts.append(ball(0.06, "#c01526", "paint", (p[0] + rng.uniform(-0.05, 0.05), p[1] - 0.17, p[2] + rng.uniform(-0.05, 0.12)), detail=10))
    for i in range(16):
        p = swag[1 + i * 38 // 16]
        parts.append(ball(0.042, "#ffffff", lights, (p[0], p[1] - 0.2, p[2] + rng.uniform(-0.08, 0.12)), detail=8))
    for x in (-2.25, 0, 2.25):
        parts += bow(0.4, RED, (x, -1.62, 3.84))
    # 초
    for x, tall in ((-1.75, 0.95), (-1.42, 0.62), (1.45, 0.62), (1.8, 0.9)):
        parts.append(lathe([(0, 0), (0.2, 0), (0.22, 0.05), (0.16, 0.08), (0, 0.08)], GOLD, at=(x, -0.62, 3.82), steps=20))
        parts.append(lathe([(0, 0), (0.11, 0), (0.115, tall - 0.03), (0.09, tall), (0.05, tall - 0.03), (0, tall - 0.03)], "#f3e4c6", at=(x, -0.62, 3.88), steps=18))
        parts.append(ball(0.05, "#ffffff", candle, (x, -0.62, 3.88 + tall + 0.12), (1, 1, 2.1), detail=12))
    fires = []
    for x, y, high, wide in ((0, -0.62, 1.35, 0.32), (-0.34, -0.55, 0.95, 0.26), (0.36, -0.58, 1.05, 0.27), (-0.14, -0.86, 0.7, 0.2), (0.2, -0.88, 0.6, 0.18)):
        profile = [(wide * math.sin(math.pi * min(1, (0.08 + t) ** 0.62)) * (1 - 0.25 * t), t * high) for t in [i / 14 for i in range(15)]]
        fires.append(lathe(profile, "#ffffff", fire, (x, y, 0.6), steps=16, wobble=lambda a, z: 0.12 * math.sin(a * 2 + z * 5), smooth=180))
    return parts, fires


def armchair():
    cloth = "#2b6b57"
    parts = [
        pillow(2.35, 2.0, 0.72, cloth, at=(0, 0, 0.78), power=7),
        pillow(1.72, 1.7, 0.52, "#347a63", at=(0, -0.14, 1.28), power=5, sag=0.12),
        pillow(2.3, 0.62, 2.3, cloth, at=(0, 0.82, 1.75), turn=(-0.12, 0, 0), power=5),
        pillow(1.6, 0.42, 1.25, "#347a63", at=(0, 0.46, 1.98), turn=(-0.14, 0, 0), power=4),
    ]
    for side in (-1, 1):
        parts.append(pillow(0.56, 2.0, 1.2, cloth, at=(side * 1.14, -0.04, 0.98), power=6))
        parts.append(pipe([(side * 1.16, -1.06, 1.55), (side * 1.16, 0.8, 1.6)], 0.33, cloth, "cloth", sides=20))
        parts.append(ball(0.33, cloth, "cloth", (side * 1.16, -1.05, 1.55), (1, 0.3, 1)))
        for y in (-0.8, 0.75):
            parts.append(lathe([(0, 0), (0.07, 0), (0.12, 0.4), (0, 0.42)], DARK, "wood-z", (side * 0.95, y, 0.05), steps=14))
    cushion = pillow(1.05, 0.42, 1.05, "#e9d8b8", "wool", at=(-0.2, 0.16, 1.98), turn=(-0.3, 0.2, 0.1), power=2.7)
    parts.append(cushion)

    def throw(u, v):
        """팔걸이에 걸친 담요"""
        a = (v - 0.45) * 4.2
        r = 0.39
        if a < -1.57:
            y, z = -1, 1.57 + (a + 1.57) * 0.55
            x = 1.16 - r
        elif a > 1.57:
            x, z = 1.16 + r + 0.03 * math.sin(u * 9), 1.57 - (a - 1.57) * 0.62
        else:
            x, z = 1.16 + math.sin(a) * r, 1.57 + math.cos(a) * r
        return (x + 0.02 * math.sin(u * 23), -0.75 + u * 1.15 + 0.04 * math.sin(v * 8), z + 0.012 * math.sin(u * 31))

    parts.append(sheet(0, 0, 40, 50, throw, "#a81a2b", "wool", thick=0.05))
    return parts


def side_table():
    parts = [
        lathe([(0, 1.5), (0.78, 1.5), (0.8, 1.54), (0.8, 1.6), (0.77, 1.63), (0, 1.63)], WOOD, "wood-x", steps=40),
        lathe([(0.1, 0.3), (0.13, 0.5), (0.08, 0.7), (0.13, 1.0), (0.08, 1.3), (0.2, 1.5)], WOOD, "wood-z", steps=20, smooth=180),
    ]
    for i in range(3):
        a = i / 3 * math.tau + 0.4
        parts.append(pipe([(math.cos(a) * r, math.sin(a) * r, z) for r, z in ((0.05, 0.45), (0.3, 0.36), (0.5, 0.1), (0.62, 0.05))], 0.055, WOOD, "wood-z"))
    # 코코아와 과자
    mug = lathe([(0, 0), (0.17, 0), (0.19, 0.03), (0.19, 0.36), (0.165, 0.36), (0.16, 0.3), (0, 0.3)], RED, at=(-0.25, -0.15, 1.63), steps=28)
    handle = pipe([(-0.43 - 0.13 * math.sin(a), -0.15, 1.82 + 0.11 * math.cos(a)) for a in [i / 10 * math.pi for i in range(11)]], 0.028, RED)
    foam = ball(0.15, "#fff4e2", at=(-0.25, -0.15, 1.95), size=(1, 1, 0.4))
    plate = lathe([(0, 0), (0.2, 0), (0.36, 0.05), (0.35, 0.07), (0.2, 0.025), (0, 0.025)], "#f3ead9", at=(0.3, 0.1, 1.63), steps=30)
    parts += [mug, handle, foam, plate]
    for i in range(6):
        a = i * 1.1
        parts.append(ball(0.12, "#b9783c", "stone", (0.3 + 0.13 * math.cos(a), 0.1 + 0.13 * math.sin(a), 1.69 + 0.035 * (i // 3)), (1, 1, 0.32), detail=14))
    return parts


def lamp():
    return [
        lathe([(0, 0), (0.44, 0), (0.46, 0.05), (0.4, 0.1), (0.08, 0.16), (0.05, 0.3), (0.045, 4.2), (0, 4.2)], "#a06f27", steps=28, smooth=70),
        lathe([(0.5, 4.95), (0.86, 3.95), (0.84, 3.95), (0.48, 4.95)], "#f7dfb0", shade_glow, steps=44, smooth=60),
        lathe([(0.51, 4.93), (0.53, 4.96), (0.51, 4.99), (0.47, 4.96)], "#a06f27", steps=44),
        lathe([(0.86, 3.93), (0.885, 3.96), (0.86, 3.99), (0.83, 3.96)], "#a06f27", steps=44),
    ]


def present(size, tall, color, band, dots=False):
    high = size * tall
    parts = [
        box(size, size, high * 0.8, color, "paint", bevel=0.03, segments=3),
        box(size * 1.06, size * 1.06, high * 0.24, color, "paint", (0, 0, high * 0.78), bevel=0.03, segments=3),
        box(size * 1.075, size * 0.17, high * 0.245, band, "cloth", (0, 0, high * 0.783), bevel=0.02),
        box(size * 0.17, size * 1.075, high * 0.245, band, "cloth", (0, 0, high * 0.783), bevel=0.02),
        box(size * 1.02, size * 0.17, high * 0.8, band, "cloth", bevel=0.02),
        box(size * 0.17, size * 1.02, high * 0.8, band, "cloth", bevel=0.02),
    ]
    if dots:
        for face in range(4):
            for u in (-0.32, 0.32):
                for v in (0.2, 0.55):
                    a = face * math.pi / 2
                    p = Vector((u * size, -size * 0.5, v * high))
                    p.rotate(Euler((0, 0, a)))
                    parts.append(ball(size * 0.065, band, "paint", p, (1, 0.12, 1), (0, 0, a), 12))
    top = high * 1.02 + size * 0.1
    return parts + bow(size * 0.42, band, (0, 0, top), (0.15, 0, 0.5)) + bow(size * 0.36, band, (0, 0, top + 0.02), (0.1, 0, 2.0))


def string_lights(a, b, swags):
    n = swags * 16
    points = []
    for i in range(n + 1):
        t = i / n
        p = Vector(a).lerp(Vector(b), t)
        p.z -= abs(math.sin(t * swags * math.pi)) * 0.72
        points.append(p)
    parts = [pipe(points, 0.018, "#20402c", sides=5)]
    for i, p in enumerate(points):
        if i % 2:
            continue
        parts.append(lathe([(0, 0), (0.03, 0), (0.03, -0.05)], "#20402c", at=p, steps=8))
        parts.append(ball(0.058, "#ffffff", lights, p - Vector((0, 0, 0.11)), (1, 1, 1.35), detail=10))
    return parts


def frame():
    parts = []
    s = 3.3
    for x, z, w, h in ((0, s / 2, s + 0.3, 0.3), (0, -s / 2, s + 0.3, 0.3), (-s / 2, 0, 0.3, s + 0.3), (s / 2, 0, 0.3, s + 0.3)):
        parts.append(box(w, 0.2, h, "#6d3a1c", "wood-x" if w > h else "wood-z", (x, -0.1, z - h / 2), bevel=0.07, segments=3))
        parts.append(box(w * 0.93, 0.16, h * 0.93 if h > 1 else 0.09, GOLD, "paint", (x * 0.91, -0.11, z * 0.91 - (h * 0.93 if h > 1 else 0.09) / 2), bevel=0.03)) if w > h else parts.append(box(0.09, 0.16, h * 0.93, GOLD, "paint", (x * 0.91, -0.11, -h * 0.465), bevel=0.03))
    return parts


BOARD_W, BOARD_H = 9.6, 4.6
FRAME = "#5b2d15"


def board(name, color, kind):
    """화면이 다가가 내용을 펼치는 벽 보드. name은 src/room/boards.ts와 맞춘다."""
    parts = []
    w, h, rim = BOARD_W, BOARD_H, 0.34
    for z in (h / 2 + rim / 2, -h / 2 - rim / 2):
        parts.append(box(w + rim * 2, 0.26, rim, FRAME, "wood-x", (0, -0.13, z - rim / 2), bevel=0.08, segments=3))
    for x in (-w / 2 - rim / 2, w / 2 + rim / 2):
        parts.append(box(rim, 0.24, h + 0.1, FRAME, "wood-z", (x, -0.12, -h / 2 - 0.05), bevel=0.08, segments=3))
    # 안쪽 금테와 네 귀의 놋쇠 장식
    for z in (h / 2 + 0.03, -h / 2 - 0.03):
        parts.append(pipe([(-w / 2 - 0.03, -0.2, z), (w / 2 + 0.03, -0.2, z)], 0.035, GOLD, sides=10))
    for x in (-w / 2 - 0.03, w / 2 + 0.03):
        parts.append(pipe([(x, -0.2, -h / 2 - 0.03), (x, -0.2, h / 2 + 0.03)], 0.035, GOLD, sides=10))
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * (w / 2 + rim / 2), sz * (h / 2 + rim / 2)
            parts.append(box(rim * 1.12, 0.06, rim * 1.12, GOLD, "paint", (x, -0.26, z - rim * 0.56), bevel=0.025))
            parts.append(ball(0.06, "#f0cf7a", at=(x, -0.3, z), size=(1, 0.6, 1), detail=12))
    parts.append(box(w + 0.1, 0.08, h + 0.1, color, kind, (0, -0.04, -h / 2 - 0.05), bevel=0))
    # 위쪽을 비추는 그림 등과 솔가지
    for x in (-2.7, 2.7):
        parts.append(pipe([(x, -0.05, h / 2 + 0.5), (x, -0.35, h / 2 + 0.95), (x, -0.8, h / 2 + 0.9)], 0.035, GOLD))
        parts.append(pipe([(x - 0.45, -0.85, h / 2 + 0.86), (x + 0.45, -0.85, h / 2 + 0.86)], 0.1, GOLD, sides=16))
        data = bpy.data.lights.new("board", "AREA")
        data.shape, data.size, data.size_y = "RECTANGLE", 2.6, 0.25
        data.color, data.energy = rgb("#ffdca8"), 60
        lit = bpy.data.objects.new("board", data)
        lit.location = (x, -1.15, h / 2 + 0.8)
        lit.rotation_euler = (math.radians(24), 0, 0)
        bpy.context.scene.collection.objects.link(lit)
        parts.append(lit)
    swag = [(-w / 2 - 0.2 + (w + 0.4) * t, -0.3, h / 2 + 0.24 - 0.12 * abs(math.sin(t * math.pi * 3))) for t in [i / 40 for i in range(41)]]
    parts.append(leafy(swag, 0.17, 2400, long=0.28))
    for i in range(20):
        p = swag[1 + i * 38 // 20]
        parts.append(ball(0.04, "#ffffff", lights, (p[0], p[1] - 0.17, p[2] + rng.uniform(-0.08, 0.1)), detail=8))
    for x in (-w / 2 - 0.1, w / 2 + 0.1):
        parts += bow(0.42, RED if name == "plan" else GOLD, (x, -0.55, h / 2 + 0.22))
    if name == "plan":
        parts.append(box(w * 0.7, 0.3, 0.07, WOOD, "wood-x", (0, -0.36, -h / 2 - 0.3), bevel=0.02))
        for x, c in ((-1.6, "#f6f1e8"), (-1.2, "#f0c65a"), (1.0, "#f6f1e8")):
            parts.append(pipe([(x, -0.4, -h / 2 - 0.2), (x + 0.3, -0.38, -h / 2 - 0.2)], 0.035, c, sides=10))
    return parts


def clock():
    return [
        lathe([(0, 0), (0.62, 0), (0.66, 0.05), (0.64, 0.12), (0.56, 0.12), (0.55, 0.07), (0, 0.07)], "#7b4323", "wood-x", turn=(math.pi / 2, 0, 0), steps=44),
        lathe([(0, 0.075), (0.54, 0.075), (0.54, 0.08), (0, 0.08)], "#f5ead2", turn=(math.pi / 2, 0, 0), steps=40),
        box(0.045, 0.02, 0.4, "#2a1a14", at=(0, -0.1, 0), turn=(0, 0.35, 0), bevel=0.005),
        box(0.05, 0.02, 0.28, "#2a1a14", at=(0, -0.1, 0), turn=(0, -1.1, 0), bevel=0.005),
    ]


def boards():
    """길이와 색이 조금씩 다른 마룻널"""
    row, y = 0, Y0 - 22.2
    while y < Y0:
        x = X0 - rng.uniform(0, 3)
        while x < X0 + 28:
            long = rng.uniform(2.6, 4.6)
            k = rng.uniform(0.72, 1.18)
            r, g, b = rgb("#a9602f")
            floor.append(box(long - 0.02, 0.6, 0.1, (r * k, g * k * rng.uniform(0.94, 1.05), b * k), "wood-x", (x + long / 2, y + 0.31, -0.1), bevel=0.012, segments=1))
            x += long
        y += 0.62
        row += 1


def build(night):
    boards()
    long = 28
    back = group(wall(long), (X0, Y0, 0))
    left = group(wall(22), (X0, Y0 - 22, 0), math.pi / 2)
    # 트리 둘레를 한 바퀴 돌 때 보이는 맞은편 두 벽
    front = group(wall(long), (X0 + long, Y0 - 22, 0), math.pi)
    right = group(wall(22), (X0 + long, Y0, 0), -math.pi / 2)
    shell.extend(back + left + front + right)
    shell.append(box(long, 22, 0.2, "#e6d3b2", "plaster", (X0 + long / 2, Y0 - 11, HIGH), bevel=0))
    for i in range(4):
        shell.append(box(0.5, 20, 0.42, "#7b4323", "wood-y", (X0 + 3 + i * 5, Y0 - 10, HIGH - 0.42), bevel=0.05))

    def back_wall(parts, x, z=0.0, y=0.0):
        return group(parts, (X0 + x, Y0 - y, z))

    def left_wall(parts, d, z=0.0, y=0.0):
        return group(parts, (X0 + y, Y0 - d, z), math.pi / 2)

    def front_wall(parts, x, z=0.0, y=0.0):
        return group(parts, (X0 + x, Y0 - 22 + y, z), math.pi)

    def right_wall(parts, d, z=0.0, y=0.0):
        return group(parts, (X0 + long - y, Y0 - d, z), -math.pi / 2)

    panes = []
    for put, x, half in ((back_wall, 3.2, 1), (left_wall, 3.7, 0), (front_wall, 3.4, 0), (front_wall, 11.0, 1), (front_wall, 19.6, 0), (right_wall, 3.4, 0), (right_wall, 10.6, 1), (right_wall, 17.6, 0)):
        parts, pane = window(night, half)
        things.extend(put(parts, x, 5.05))
        panes.append(put([pane], x, 5.05)[0])
    books, _ = bookshelf(decor=1)
    things.extend(back_wall(books, 8.5))
    books, _ = bookshelf(decor=0)
    things.extend(left_wall(books, 7.9))
    things.extend(back_wall(plant((0.75, -0.5, 4.15), 1.0), 8.5))
    things.extend(back_wall([lathe([(0, 0), (0.24, 0), (0.3, 0.1), (0.36, 0.4), (0.2, 0.78), (0.14, 0.9), (0.18, 1.0), (0.13, 0.98), (0, 0.9)], "#1f5f73", at=(-0.85, -0.5, 4.15), smooth=180)], 8.5))
    things.extend(left_wall(plant((-0.6, -0.5, 4.15), 1.05), 7.9))
    things.extend(back_wall(clock(), 8.5, 6.6))
    for put, x in ((front_wall, 7.2), (right_wall, 7.0), (front_wall, 15.3), (front_wall, 23.9), (right_wall, 14.1)):
        books, _ = bookshelf(decor=x > 8)
        things.extend(put(books, x))
        things.extend(put(plant((0.6 if x > 7 else -0.6, -0.5, 4.15), 1.0), x))
    things.extend(front_wall(clock(), 7.2, 6.6))
    things.extend(group(armchair(), (X0 + 11.2, Y0 - 19.6, 0), 2.7))
    things.extend(group(lamp(), (X0 + 1.6, Y0 - 20.4, 0)))
    things.extend(group(armchair(), (X0 + 25.2, Y0 - 11.2, 0), -1.9))
    things.extend(string_lights((X0 + 27, Y0 - 21.38, HIGH - 0.62), (X0 + 0.35, Y0 - 21.38, HIGH - 0.62), 8))
    things.extend(string_lights((X0 + 27.38, Y0 - 0.35, HIGH - 0.62), (X0 + 27.38, Y0 - 21, HIGH - 0.62), 7))
    parts, fires = fireplace()
    things.extend(back_wall(parts, 13.4))
    flames.extend(back_wall(fires, 13.4))
    things.extend(back_wall(frame(), 13.4, 6.45, 0.02))
    boards_on_wall.extend(back_wall(board("budget", "#8c0f20", "felt"), 21.7, 4.5, 0.16))
    boards_on_wall.extend(left_wall(board("plan", "#1d4a3a", "chalk"), 15.4, 4.5, 0.16))
    things.extend(group(armchair(), (8.6, 1.9, 0), -0.95))
    things.extend(group(side_table(), (6.35, 3.7, 0), 0.3))
    things.extend(group(lamp(), (X0 + 1.55, Y0 - 1.6, 0)))
    things.extend(string_lights((X0 + 0.35, Y0 - 0.62, HIGH - 0.62), (X0 + 27, Y0 - 0.62, HIGH - 0.62), 8))
    things.extend(string_lights((X0 + 0.62, Y0 - 0.35, HIGH - 0.62), (X0 + 0.62, Y0 - 21, HIGH - 0.62), 7))
    gifts = [
        (1.0, 0.85, "#a3182a", "#f1dfb4", 1.75, -1.75, 0.3, True),
        (0.72, 1.0, "#efe3cd", "#a3182a", 2.45, -0.75, 0.9, False),
        (0.8, 0.7, GREEN, "#f1dfb4", 0.35, -2.55, 0.15, False),
        (1.1, 0.8, "#1f5f73", "#f1dfb4", -1.6, -1.85, -0.35, False),
        (0.62, 0.9, "#d9a03c", "#a3182a", -0.75, -2.6, 0.6, True),
        (0.7, 0.9, "#a3182a", "#efe3cd", -2.5, -0.85, 1.1, False),
        (0.62, 0.7, "#efe3cd", GREEN, 1.7, -1.72, 1.0, False),
    ]
    for i, (size, tall, color, band, x, y, turn, dots) in enumerate(gifts):
        z = 0.1 if i < 6 else 1.05
        things.extend(group(present(size, tall, color, band, dots), (x, y, z), turn))
    # 벽난로 옆의 땔감 바구니와 선물
    for i, (size, tall, color, band, x, y, turn) in enumerate(((1.15, 0.9, GREEN, "#efe3cd", 3.4, 5.6, 0.2), (0.8, 0.9, "#a3182a", "#f1dfb4", 3.35, 5.55, 0.7))):
        things.extend(group(present(size, tall, color, band), (x, y, 0 if i == 0 else 1.1), turn))
    return panes


def light_up(scene):
    """난로, 등, 전구가 비추고 창에서는 푸른 달빛이 든다. 앞쪽의 큰 빛은 화면을 고르게 밝힌다."""

    def area(name, at, target, size, color, power):
        data = bpy.data.lights.new(name, "AREA")
        data.shape = "DISK"
        data.size = size
        data.color = rgb(color)
        data.energy = power
        made = bpy.data.objects.new(name, data)
        made.location = at
        made.rotation_euler = (Vector(target) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(made)

    def point(name, at, size, color, power):
        data = bpy.data.lights.new(name, "POINT")
        data.shadow_soft_size = size
        data.color = rgb(color)
        data.energy = power
        made = bpy.data.objects.new(name, data)
        made.location = at
        scene.collection.objects.link(made)

    area("front", (-1.5, -12.5, 8.6), (1, 2, 1.5), 5, "#ffd9a8", 1500)
    area("top", (1.5, -1, 8.7), (1.5, 0, 0), 5, "#ffcf98", 420)
    # 보드에 쓴 글이 어디서나 잘 읽히게 고르게 비춘다
    area("budget", (X0 + 21.7, Y0 - 9, 5), (X0 + 21.7, Y0, 4.2), 7, "#ffe0b8", 620)
    area("plan", (X0 + 9, Y0 - 15.4, 5), (X0, Y0 - 15.4, 4.2), 7, "#ffe0b8", 620)
    point("lamp", (X0 + 1.55, Y0 - 1.6, 4.4), 0.3, "#ffb765", 330)
    point("hearth", (X0 + 13.4, Y0 - 1.0, 1.25), 0.35, "#ff7a2c", 420)
    point("tree", (0, 0, 2.2), 1.6, "#ffb45e", 160)
    # 맞은편 두 벽
    area("far-front", (2, -3, 8), (0, -15, 3), 5, "#ffcf98", 520)
    area("far-right", (9, 0, 8), (21, 0, 3), 5, "#ffcf98", 520)
    point("far-lamp", (X0 + 1.6, Y0 - 20.4, 4.4), 0.3, "#ffb765", 330)
    for x, y in ((X0 + 3.2, Y0 - 0.25), (X0 + 0.25, Y0 - 3.7)):
        area("moon", (x, y, 5.1), (x + (3 if y < 5 else 0), y - (3 if y > 5 else 0), 1.5), 2.6, "#7fa4ff", 60)
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (*rgb("#ffcf9e"), 1)
    background.inputs[1].default_value = 0.16


def stand_in():
    """구울 때 그림자를 드리울 트리와 러그"""
    tree = lathe([(0, 0.95), (2.6, 1.0), (1.7, 2.6), (1.0, 4.4), (0.1, 6.2), (0, 6.2)], "#1f5a3a", steps=40)
    trunk = lathe([(0, 0), (0.35, 0), (0.3, 1.1), (0, 1.1)], DARK, steps=16)
    return [tree, trunk]


def night_material(path):
    """night.py가 그린 창밖 그림. 왼쪽 창에는 왼쪽 절반, 뒤쪽 창에는 오른쪽 절반을 건다."""
    made = bpy.data.materials.new("night")
    made.use_nodes = True
    nodes, links = made.node_tree.nodes, made.node_tree.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    emit = nodes.new("ShaderNodeEmission")
    picture = nodes.new("ShaderNodeTexImage")
    picture.image = bpy.data.images.load(path)
    place = nodes.new("ShaderNodeAttribute")
    place.attribute_name = "view"
    links.new(place.outputs["Vector"], picture.inputs[0])
    links.new(picture.outputs[0], emit.inputs[0])
    links.new(emit.outputs[0], out.inputs[0])
    return made


# ---- 빛 굽기 ----

# 카메라가 가는 자리. 여기서 등을 돌린 면은 버려 그림을 아낀다.
EYES = [(-5.4, -17.5, 4), (12, -14.5, 8), (18, -5, 3), (18, -4, 7), (9, -8, 2.5), (7, -17.5, 5.8), (4.5, -11, 3), (3, -9, 6), (X0 + 21.7, -5, 4.6), (X0 + 11, Y0 - 15.4, 4.6), (1, -20, 6),
    (0, 6, 4), (-6, 0, 4), (-5, 5.5, 5), (8, 5.5, 5), (0, -2, 1.5)]


def drop_hidden(made):
    bm = bmesh.new()
    bm.from_mesh(made.data)
    outside = lambda at: at.x > X0 + 28.01 or at.y < Y0 - 22.01
    away = [f for f in bm.faces if outside(f.calc_center_median()) or all((Vector(e) - f.calc_center_median()).dot(f.normal) < -0.02 for e in EYES)]
    bmesh.ops.delete(bm, geom=away, context="FACES")
    bm.to_mesh(made.data)
    bm.free()


def unwrap(made, margin):
    bpy.ops.object.select_all(action="DESELECT")
    made.select_set(True)
    bpy.context.view_layer.objects.active = made
    uv = made.data.uv_layers.new(name="light")
    made.data.uv_layers.active = uv
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0, scale_to_bounds=False)
    bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(rotate=True, margin=margin, margin_method="FRACTION", shape_method="AABB")
    bpy.ops.object.mode_set(mode="OBJECT")


def bake(scene, folder, tree, rug):
    small = float(os.environ.get("SMALL", 1))
    samples = int(os.environ.get("SAMPLES", 96))

    def split(parts, glowing_only):
        return [p for p in parts if (p.type == "MESH") and (p.data.materials[0].name in ("lights", "candle")) == glowing_only]

    solid = {name: split(parts, False) for name, parts in (("floor", floor), ("shell", shell), ("boards", boards_on_wall), ("things", things))}
    glow = join(split(shell + floor + things + boards_on_wall, True), "glow")
    glow.visible_diffuse = glow.visible_shadow = False
    for one in flames:
        one.visible_diffuse = one.visible_shadow = False
    sizes = {"floor": 2048, "shell": 3072, "boards": 3072, "things": 4096}
    baked = [(join(solid[name], name), size) for name, size in sizes.items()] + [(rug, 1024)]
    rug.name = "rug"
    only = os.environ.get("ONLY", "").split(",")  # 한 부분만 다시 구울 때 그 이름
    for made, size in baked:
        if made is not rug:
            drop_hidden(made)
        size = int(size * small)
        unwrap(made, 2.5 / size)
        names = [m.name for m in made.data.materials]
        print(made.name, len(made.data.polygons), names, flush=True)
        if only != [""] and made.name not in only:
            continue
        image = bpy.data.images.new("bake", size, size, float_buffer=True)
        image.colorspace_settings.name = "Non-Color"
        for mat in made.data.materials:
            nodes = mat.node_tree.nodes
            node = nodes.get("bake") or nodes.new("ShaderNodeTexImage")
            node.name = "bake"
            node.image = image
            nodes.active = node
        settings = scene.render.bake
        settings.margin = 0
        settings.use_clear = True

        def run(kind, count, **passes):
            scene.cycles.samples = count
            for key in ("direct", "indirect", "color"):
                setattr(settings, "use_pass_" + key, passes.get(key, False))
            bpy.ops.object.bake(type=kind)
            pixels = np.empty(size * size * 4, np.float32)
            image.pixels.foreach_get(pixels)
            return pixels.reshape(size, size, 4).copy()

        light = run("DIFFUSE", samples, direct=True, indirect=True)
        color = run("DIFFUSE", 2, color=True)
        shine = run("EMIT", 1)
        np.savez(os.path.join(folder, made.name + ".npz"), light=light, color=color, shine=shine)
        bpy.data.images.remove(image)
        for mat in made.data.materials:
            mat.node_tree.nodes.remove(mat.node_tree.nodes["bake"])
    bpy.ops.object.select_all(action="DESELECT")
    for i, one in enumerate(flames):
        one.name = one.data.name = f"flame-{i}"
    for made in [m for m, _ in baked] + [glow] + flames:
        for layer in list(made.data.color_attributes):
            made.data.color_attributes.remove(layer)
        for layer in [u for u in made.data.uv_layers if u.name != "light"]:
            made.data.uv_layers.remove(layer)
        made.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(folder, "room.glb"), use_selection=True, export_materials="NONE", export_normals=False)


if __name__ == "__main__":
    scene = start()
    lights = glowing("lights", rgb("#ffcf87"), 9)
    candle = glowing("candle", rgb("#ffb14d"), 14)
    fire = glowing("fire", rgb("#ff8a2b"), 7)
    shade_glow = glowing("shade", rgb("#ffd796"), 1.1)
    panes = build(night_material(os.path.join(os.path.dirname(os.path.abspath(__file__)), "night.png")))
    light_up(scene)
    tree = stand_in()
    rug = lathe([(0, 0), (4.95, 0), (5, 0.03), (4.95, 0.07), (0, 0.07)], "#eee6da", "wool", steps=120, wobble=None)
    if "--bake" in sys.argv:
        bake(scene, sys.argv[sys.argv.index("--bake") + 1], tree, rug)
    if "--look" in sys.argv:
        a = float(os.environ.get("AT", 0)) + 0.38
        d, h = 19, 3.3
        eye = (math.sin(a) * d * 1, -math.cos(a) * d, h + d * 0.13)
        side = (-math.cos(a) * -1, 0)
        shot(sys.argv[sys.argv.index("--look") + 1], eye, (0, 0, h), 30, 1060, 730, 24)
