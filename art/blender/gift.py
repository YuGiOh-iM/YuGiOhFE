"""시작 화면의 선물 상자. 상자와 뚜껑을 같은 자리에서 따로 찍는다. python gift.py 저장할폴더"""

import math
import os
import sys

import bpy
from kit import ball, box, glowing, rgb, sheet, shot, start
from mathutils import Vector
from PIL import Image

RED, GOLD = "#b3121f", "#efbf55"
SIZE, TALL, WALL = 2.0, 1.55, 0.09

scene = start()
scene.render.film_transparent = True
light = glowing("inside", rgb("#ffc861"), 6)

half = SIZE / 2
base = [box(SIZE - 0.1, SIZE - 0.1, 0.06, RED, at=(0, 0, 0))]
for turn in range(4):
    a = turn * math.pi / 2
    out = Vector((math.sin(a), -math.cos(a), 0))
    wide = SIZE if turn % 2 == 0 else SIZE - WALL * 2
    w, d = (wide, WALL) if turn % 2 == 0 else (WALL, wide)
    p = out * (half - WALL / 2)
    base.append(box(w, d, TALL, RED, "paint", (p.x, p.y, 0), bevel=0.03, segments=3))
    p = out * (half + 0.005)
    w, d = (0.36, 0.05) if turn % 2 == 0 else (0.05, 0.36)
    base.append(box(w, d, TALL, GOLD, "cloth", (p.x, p.y, 0.005), bevel=0.015))
    # 포장지의 물방울무늬
    along = Vector((-out.y, out.x, 0))
    for row in range(4):
        for i in range(-3, 4):
            u = (i + (row % 2) / 2) * 0.3
            if 0.26 < abs(u) < half - 0.1:
                q = out * half + along * u
                base.append(ball(0.045, "#ffe7c4", "paint", (q.x, q.y, 0.2 + row * 0.32), (1, 0.18, 1), (0, 0, a), 14))
inside = box(SIZE - WALL * 2 - 0.02, SIZE - WALL * 2 - 0.02, 0.05, "#ffffff", light, (0, 0, TALL * 0.6), bevel=0)
base.append(inside)

LID = 0.46
lid = [
    box(SIZE + 0.16, SIZE + 0.16, LID, RED, "paint", (0, 0, TALL - 0.1), bevel=0.05, segments=4),
    box(SIZE + 0.19, 0.36, LID + 0.03, GOLD, "cloth", (0, 0, TALL - 0.11), bevel=0.03),
    box(0.36, SIZE + 0.19, LID + 0.03, GOLD, "cloth", (0, 0, TALL - 0.11), bevel=0.03),
]
top = TALL - 0.1 + LID + 0.02


def loop(turn, long, high, wide):
    """매듭에서 나와 둥글게 돌아오는 리본 고리 하나"""

    def at(u, v):
        t = u * math.pi * 2
        out = long * (1 - math.cos(t)) / 2
        up = 0.16 + high * (math.sin(t) * 0.62 + (1 - math.cos(t)) * 0.24)
        spread = (v - 0.5) * wide * (0.35 + 0.65 * math.sin(u * math.pi) ** 0.6)
        up += 0.035 * math.cos((v - 0.5) * math.pi * 2)
        return (math.cos(turn) * out - math.sin(turn) * spread, math.sin(turn) * out + math.cos(turn) * spread, top + up)

    return sheet(0, 0, 44, 10, at, GOLD, "paint", thick=0.022)


def tail(turn, long, wide):
    """뚜껑 위로 늘어진 리본 끝"""

    def at(u, v):
        spread = (v - 0.5) * wide * (0.5 + 0.5 * min(1, u * 3))
        out = long * u - (0.14 * abs(v - 0.5) * -2 if u > 0.97 else 0)
        up = 0.2 * (1 - u) ** 2 + 0.05 + 0.06 * math.sin(u * 9) * (1 - u)
        return (math.cos(turn) * out - math.sin(turn) * spread, math.sin(turn) * out + math.cos(turn) * spread, top + up)

    return sheet(0, 0, 30, 8, at, GOLD, "paint", thick=0.02)


for turn, long, high, wide in (
    (-0.35, 0.92, 0.62, 0.42), (2.75, 0.92, 0.62, 0.42), (1.2, 0.8, 0.66, 0.4), (-1.9, 0.8, 0.6, 0.4),
    (0.45, 0.5, 0.85, 0.34), (3.5, 0.5, 0.85, 0.34), (-1.1, 0.46, 0.9, 0.32),
):
    lid.append(loop(turn, long, high, wide))
lid += [tail(-0.95, 1.1, 0.3), tail(-2.45, 1.1, 0.3), ball(0.17, GOLD, "paint", (0, 0, top + 0.26), (1, 1, 0.8))]


def area(at, size, color, power):
    data = bpy.data.lights.new("light", "AREA")
    data.size, data.color, data.energy = size, rgb(color), power
    made = bpy.data.objects.new("light", data)
    made.location = at
    made.rotation_euler = (Vector((0, 0, 1)) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(made)


area((-5, -6, 6), 3, "#ffe3bd", 620)
area((6, -4, 3), 4, "#ff9a5c", 170)
area((1, 5, 6), 3, "#ffd9a0", 420)
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (*rgb("#ffcf9e"), 1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.3

for name, shown, hidden in (("gift-box", base, lid), ("gift-lid", lid, base)):
    for part in shown:
        part.hide_render = False
    for part in hidden:
        part.hide_render = True
    path = os.path.join(sys.argv[1], name)
    a = 0.5
    shot(path + ".png", (math.sin(a) * 11, -math.cos(a) * 11, 5.4), (0, 0, 1.35), 23, 900, 900, 40)
    Image.open(path + ".png").save(path + ".webp", quality=86)
    os.remove(path + ".png")
