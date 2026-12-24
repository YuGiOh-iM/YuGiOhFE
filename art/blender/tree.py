"""별, 장식, 기차를 만들고 그늘을 색에 섞어 tree.glb로 내보낸다.

python art/blender/tree.py --look 그림.png
python art/blender/tree.py --out 폴더
"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))

import bpy  # noqa: E402
from kit import *  # noqa: E402, F403

RED, GREEN, WHITE = "#b3131f", "#17573f", "#f6f1e8"


def trunk():
    return join([lathe([(0, 0), (0.46, 0), (0.36, 0.22), (0.3, 1.3), (0, 1.3)], "#6a3f24", steps=20, wobble=lambda a, z: 0.06 * math.sin(a * 7))], "trunk")


# ---- 장식: 매다는 고리가 원점이고 아래로 늘어진다. 앞은 -y ----


def loop_ring(color="#d9a03c"):
    return pipe([(math.cos(a) * 0.045, 0, 0.02 + math.sin(a) * 0.045) for a in [i / 12 * math.tau for i in range(12)]], 0.012, color, closed=True, sides=6)


def eyes(z, y, gap=0.075, r=0.024):
    return [ball(r, "#1c1210", at=(side * gap, y, z), detail=10) for side in (-1, 1)]


def cap(z, tilt=0.35):
    """털 달린 빨간 모자"""
    return [
        pipe([(0, 0, z), (0.02, 0, z + 0.1), (0.09, 0, z + 0.2), (0.2, 0, z + 0.21), (0.27, 0, z + 0.14)], lambda t: 0.185 * (1 - t) ** 0.8 + 0.022, RED, sides=16),
        lathe([(0.15, -0.045), (0.2, -0.04), (0.215, 0), (0.2, 0.04), (0.15, 0.045)], WHITE, at=(0, 0, z), steps=20, smooth=180),
        ball(0.06, WHITE, at=(0.29, 0, z + 0.1), detail=12),
    ]


def santa():
    skin = "#e8b18f"
    return join(
        [
            ball(0.2, skin, at=(0, 0, -0.32), size=(1, 0.92, 1)),
            ball(0.21, WHITE, at=(0, -0.02, -0.44), size=(1.05, 0.88, 0.92)),
            *[ball(0.075, WHITE, at=(math.cos(a) * 0.15, -0.13, -0.47 + math.sin(a) * 0.13), detail=10) for a in [i * 0.52 + 3.4 for i in range(6)]],
            ball(0.075, WHITE, at=(-0.065, -0.19, -0.375), size=(1.25, 0.6, 0.6), turn=(0, -0.3, 0), detail=12),
            ball(0.075, WHITE, at=(0.065, -0.19, -0.375), size=(1.25, 0.6, 0.6), turn=(0, 0.3, 0), detail=12),
            ball(0.045, "#d9805f", at=(0, -0.215, -0.335), detail=12),
            *eyes(-0.285, -0.18),
            *cap(-0.21),
            loop_ring(),
        ],
        "santa",
    )


def snowman():
    parts = [
        ball(0.235, "#f4f4f6", at=(0, 0, -0.62)),
        ball(0.165, "#f4f4f6", at=(0, 0, -0.33)),
        lathe([(0, 0.02), (0.04, 0.02), (0.005, 0.2), (0, 0.2)], "#e8792b", at=(0, -0.13, -0.33), turn=(math.pi / 2, 0, 0), steps=10),
        *eyes(-0.285, -0.15, 0.055, 0.02),
        *[ball(0.02, "#1c1210", at=(0, -0.225 - 0.008 * i, -0.55 - i * 0.08), detail=8) for i in range(3)],
        pipe([(math.cos(a) * 0.15, math.sin(a) * 0.15, -0.46 + 0.015 * math.sin(a * 2)) for a in [i / 20 * math.tau for i in range(20)]], 0.042, RED, closed=True),
        pipe([(0.1, -0.13, -0.46), (0.12, -0.23, -0.55), (0.12, -0.24, -0.68)], 0.038, RED, sides=8),
        lathe([(0, 0), (0.2, 0), (0.2, 0.025), (0.125, 0.03), (0.12, 0.17), (0, 0.17)], "#24201f", at=(0, 0, -0.2), steps=22),
        lathe([(0.127, 0), (0.127, 0.045)], RED, at=(0, 0, -0.165), steps=22),
        loop_ring(),
    ]
    for side in (-1, 1):
        parts.append(pipe([(side * 0.2, 0, -0.55), (side * 0.3, -0.02, -0.46), (side * 0.37, -0.03, -0.4)], 0.014, "#5a3520", sides=6))
    return join(parts, "snowman")


def gingerbread():
    cookie, edge = "#a9622c", "#f7efe0"
    outline = []

    def arc(cx, cz, r, a0, a1, n):
        for i in range(n + 1):
            a = a0 + (a1 - a0) * i / n
            outline.append((cx + math.cos(a) * r, cz + math.sin(a) * r))

    arc(0, -0.2, 0.155, -0.9, math.pi + 0.9, 18)
    arc(-0.23, -0.4, 0.075, 1.75, 4.5, 8)
    arc(-0.13, -0.76, 0.085, 2.7, 5.9, 8)
    arc(0.13, -0.76, 0.085, -2.75, 0.45, 8)
    arc(0.23, -0.4, 0.075, -1.35, 1.4, 8)
    bm = bmesh.new()
    face = bm.faces.new([bm.verts.new((x, -0.05, z)) for x, z in outline])
    out = bmesh.ops.extrude_face_region(bm, geom=[face])
    bmesh.ops.translate(bm, verts=[v for v in out["geom"] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0.1, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    rims = [e for e in bm.edges if len(e.link_faces) == 2 and any(len(f.verts) > 4 for f in e.link_faces)]
    bmesh.ops.bevel(bm, geom=rims, offset=0.028, segments=3, affect="EDGES", profile=0.6)
    body = finish(bm, cookie, smooth=60)
    ice = [(x * 0.82, -0.055, (z + 0.42) * 0.86 - 0.42) for x, z in outline]
    parts = [body, pipe(ice, 0.013, edge, closed=True, sides=6), *eyes(-0.17, -0.055, 0.055, 0.021)]
    parts.append(pipe([(math.cos(a) * 0.075, -0.056, -0.2 + math.sin(a) * 0.07) for a in [math.pi * (1.15 + 0.7 * i / 8) for i in range(9)]], 0.012, edge, sides=6))
    for i, color in enumerate((RED, "#2b8a57", RED)):
        parts.append(ball(0.029, color, at=(0, -0.055, -0.4 - i * 0.095), detail=10))
    for side in (-1, 1):
        parts.append(ball(0.05, "#d9604c", at=(side * 0.1, -0.05, -0.215), size=(0.6, 0.3, 0.6), detail=8))
    parts.append(loop_ring())
    return join(parts, "gingerbread")


def cane():
    path = [(0.1, 0, -0.78 + i * 0.06) for i in range(10)]
    path += [(-0.03 + 0.13 * math.cos(a), 0, -0.2 + 0.13 * math.sin(a)) for a in [i / 12 * math.pi for i in range(1, 13)]]
    path += [(-0.16, 0, -0.26)]
    # 줄무늬가 또렷하게 잘게 나눈다
    fine = []
    for a, b in zip(path, path[1:]):
        for i in range(4):
            fine.append(tuple(p + (q - p) * i / 4 for p, q in zip(a, b)))
    fine.append(path[-1])
    made = pipe(fine, 0.05, WHITE, sides=16)
    layer = made.data.color_attributes["paint"]
    red, white = rgb(RED), rgb(WHITE)
    for poly in made.data.polygons:
        ring, side = divmod(poly.index, 16)
        color = red if ((ring / 9 + side / 16) % 1) < 0.5 else white
        for loop in poly.loop_indices:
            layer.data[loop].color = (*color, 1)
    parts = [made] + bow(0.17, GREEN, (0.1, -0.06, -0.42))
    for part in parts:
        part.data.materials.clear()
        part.data.materials.append(look("paint"))
    return join(parts, "cane")


def bow(size, color, at):
    parts = []
    for side in (-1, 1):
        parts.append(ball(size * 0.5, color, at=(at[0] + side * size * 0.52, at[1], at[2] + size * 0.12), size=(1, 0.42, 0.62), turn=(0, side * -0.35, 0), detail=14))
        parts.append(pipe([(at[0], at[1], at[2]), (at[0] + side * size * 0.3, at[1] - 0.01, at[2] - size * 0.5), (at[0] + side * size * 0.5, at[1], at[2] - size)], size * 0.13, color, sides=8))
    parts.append(ball(size * 0.24, color, at=at, size=(1, 0.8, 1), detail=12))
    return parts


def bells():
    parts = []
    for side in (-1, 1):
        bell = lathe([(0, 0), (0.05, -0.005), (0.09, -0.05), (0.105, -0.16), (0.13, -0.26), (0.185, -0.33), (0.175, -0.345), (0.11, -0.28), (0, -0.25)], "#e3a93a", steps=26, smooth=70)
        clap = ball(0.05, "#a8701c", at=(0, 0, -0.33), detail=12)
        for part in (bell, clap):
            part.matrix_basis = Matrix.Translation((side * 0.1, 0, -0.13)) @ Matrix.Rotation(side * -0.42, 4, "Y") @ part.matrix_basis
        parts += [bell, clap]
    parts += bow(0.2, RED, (0, -0.09, -0.12)) + [loop_ring()]
    return join(parts, "bells")


def reindeer():
    fur, light = "#8a5430", "#d9b48a"
    parts = [
        ball(0.2, fur, at=(0, 0, -0.42), size=(1, 0.95, 1.02)),
        ball(0.125, light, at=(0, -0.14, -0.5), size=(1.1, 0.85, 0.85)),
        ball(0.058, "#d3131f", at=(0, -0.245, -0.455), detail=14),
        *eyes(-0.37, -0.175, 0.075, 0.026),
        pipe([(math.cos(a) * 0.15, math.sin(a) * 0.15, -0.6) for a in [i / 18 * math.tau for i in range(18)]], 0.04, GREEN, closed=True),
        loop_ring(),
    ]
    for side in (-1, 1):
        parts.append(ball(0.075, fur, at=(side * 0.23, 0, -0.32), size=(1.3, 0.5, 0.7), turn=(0, side * 0.5, 0), detail=14))
        horn = [(side * 0.08, 0, -0.25), (side * 0.13, 0, -0.12), (side * 0.2, 0, -0.04), (side * 0.21, 0, 0.06)]
        parts.append(pipe(horn, lambda t: 0.026 - 0.01 * t, light, sides=8))
        parts.append(pipe([(side * 0.14, 0, -0.1), (side * 0.09, 0, -0.01), (side * 0.1, 0, 0.05)], 0.018, light, sides=8))
        parts.append(pipe([(side * 0.18, 0, -0.06), (side * 0.27, 0, -0.03)], 0.018, light, sides=8))
    return join(parts, "reindeer")


def stocking():
    foot = [(-0.06, 0, -0.1), (-0.06, 0, -0.34), (-0.04, 0, -0.47), (0.04, 0, -0.55), (0.16, 0, -0.56), (0.2, 0, -0.55)]
    return join(
        [
            pipe(foot, lambda t: 0.115 if t < 0.6 else 0.115 - 0.03 * (t - 0.6) / 0.4, RED, sides=16),
            ball(0.09, WHITE, at=(0.19, 0, -0.55), detail=14),
            ball(0.1, WHITE, at=(-0.05, 0, -0.5), detail=14),
            lathe([(0.1, -0.07), (0.145, -0.06), (0.155, 0), (0.145, 0.06), (0.1, 0.07)], WHITE, at=(-0.06, 0, -0.1), steps=18, smooth=180),
            loop_ring(),
        ],
        "stocking",
    )


def star():
    """모서리가 둥글게 부푼 별"""
    bm = bmesh.new()
    n = 100
    rim = []
    for i in range(n):
        a = i / n * math.tau + math.pi / 2
        point = 0.5 + 0.5 * math.cos((a - math.pi / 2) * 5)
        r = 0.34 + 0.38 * point**1.5
        rim.append((a, r, point))
    rows = []
    for k in range(9):
        f = k / 8
        s = math.sin(f * math.pi)
        rows.append([bm.verts.new((math.cos(a) * r * s, (0.24 * math.cos(f * math.pi)) * (1 - 0.1 * p), math.sin(a) * r * s)) for a, r, p in rim])
    for low, high in zip(rows, rows[1:]):
        for i in range(n):
            bm.faces.new((low[i], low[(i + 1) % n], high[(i + 1) % n], high[i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return join([finish(bm, "#ffc94f", smooth=180)], "star")


def wheels(xs, r=0.15):
    parts = []
    for x in xs:
        for side in (-1, 1):
            y = side * 0.27
            parts.append(lathe([(r * 0.72, -0.03), (r, -0.035), (r, 0.035), (r * 0.72, 0.03)], "#c98a2b", at=(x, y, r), turn=(math.pi / 2, 0, 0), steps=26))
            parts.append(ball(r * 0.26, "#c98a2b", at=(x, y, r), size=(1, 1.4, 1), detail=12))
            for i in range(3):
                parts.append(box(r * 1.6, 0.03, 0.028, "#c98a2b", at=(x, y, r), turn=(0, i * math.pi / 3, 0), bevel=0.008))
    return parts


def engine():
    red, gold = RED, "#e0a63c"
    return join(
        [
            box(1.06, 0.46, 0.12, "#2a1c1a", at=(0, 0, 0.22), bevel=0.04),
            lathe([(0, -0.36), (0.2, -0.36), (0.225, -0.33), (0.225, 0.3), (0.2, 0.36), (0, 0.38)], red, at=(0.18, 0, 0.55), turn=(0, math.pi / 2, 0), steps=30, smooth=60),
            *[lathe([(0.23, -0.022), (0.24, 0), (0.23, 0.022)], gold, at=(x, 0, 0.55), turn=(0, math.pi / 2, 0), steps=30) for x in (-0.02, 0.2, 0.42)],
            ball(0.075, "#ffe9a8", at=(0.56, 0, 0.6), size=(0.6, 1, 1), detail=14),
            box(0.44, 0.56, 0.5, GREEN, at=(-0.3, 0, 0.32), bevel=0.05, segments=3),
            *[box(0.05, 0.05, 0.24, GREEN, at=(-0.3 + sx * 0.18, sy * 0.24, 0.8), bevel=0.015) for sx in (-1, 1) for sy in (-1, 1)],
            pillow(0.66, 0.74, 0.16, red, "paint", at=(-0.3, 0, 1.08), power=5, detail=8),
            lathe([(0.06, 0), (0.065, 0.16), (0.12, 0.28), (0.13, 0.33), (0.1, 0.33), (0.08, 0.28), (0, 0.26)], gold, at=(0.42, 0, 0.74), steps=20, smooth=60),
            lathe([(0.075, 0), (0.08, 0.04), (0.05, 0.11), (0, 0.13)], gold, at=(0.12, 0, 0.76), steps=18, smooth=180),
            pipe([(0.56, -0.2, 0.28), (0.68, 0, 0.12), (0.56, 0.2, 0.28)], 0.05, gold),
            *wheels((-0.32, 0.05, 0.36)),
        ],
        "engine",
    )


def wagon(name, body, trim, load):
    parts = [
        box(0.94, 0.5, 0.1, "#2a1c1a", at=(0, 0, 0.22), bevel=0.04),
        box(0.9, 0.56, 0.3, body, at=(0, 0, 0.3), bevel=0.05, segments=3),
        box(0.96, 0.62, 0.06, trim, at=(0, 0, 0.58), bevel=0.025),
        *[ball(0.045, trim, at=(x, side * 0.285, 0.45), size=(1, 0.4, 1), detail=10) for x in (-0.26, 0, 0.26) for side in (-1, 1)],
        *wheels((-0.27, 0.27)),
        *load,
    ]
    return join(parts, name)


def gift(size, color, band, at, turn):
    parts = [
        box(size, size, size * 0.86, color, bevel=0.025),
        box(size * 1.03, size * 0.2, size * 0.88, band, bevel=0.02),
        box(size * 0.2, size * 1.03, size * 0.88, band, bevel=0.02),
        *bow(size * 0.42, band, (0, 0, size * 0.98)),
    ]
    return group(parts, at, turn)


def train():
    tree = [lathe([(0, z), (r, z), (r * 0.98, z + 0.03), (0.02, z + 0.28), (0, z + 0.28)], "#2b8a57", steps=18, wobble=lambda a, h: 0.08 * math.sin(a * 6), smooth=60) for z, r in ((0.66, 0.26), (0.8, 0.21), (0.94, 0.15))]
    tree.append(ball(0.05, "#ffc94f", at=(0, 0, 1.24), detail=10))
    sweets = [ball(0.13, c, at=(x, y, 0.66 + z), detail=16) for c, x, y, z in ((RED, -0.24, 0.1, 0), (WHITE, 0.02, -0.12, 0), ("#e0a63c", 0.27, 0.08, 0), ("#2b8a57", -0.05, 0.13, 0.02), ("#1f6f86", -0.13, -0.08, 0.14), (RED, 0.14, 0.02, 0.16))]
    return [
        engine(),
        wagon("wagon-tree", RED, "#e0a63c", tree),
        wagon("wagon-gift", GREEN, "#e0a63c", gift(0.4, "#efe3cd", RED, (-0.17, 0, 0.62), 0.2) + gift(0.3, "#1f6f86", "#f1dfb4", (0.24, 0.02, 0.62), 0.6)),
        wagon("wagon-candy", RED, "#e0a63c", sweets),
    ]


# ---- 그늘을 색에 섞어 내보내기 ----


def shade_in(made, samples=48, floor=0.35, reach=1.0):
    scene = bpy.context.scene
    mesh = made.data
    layer = mesh.color_attributes.new("shade", "FLOAT_COLOR", "CORNER")
    mesh.color_attributes.active_color = layer
    bpy.ops.object.select_all(action="DESELECT")
    made.select_set(True)
    bpy.context.view_layer.objects.active = made
    scene.cycles.samples = samples
    scene.world.light_settings.distance = reach
    scene.render.bake.target = "VERTEX_COLORS"
    bpy.ops.object.bake(type="AO")
    n = len(mesh.loops)
    dark, base = np.zeros(n * 4, np.float32), np.zeros(n * 4, np.float32)
    mesh.color_attributes["shade"].data.foreach_get("color", dark)
    mesh.color_attributes["paint"].data.foreach_get("color", base)
    dark, base = dark.reshape(-1, 4), base.reshape(-1, 4)
    base[:, :3] *= (floor + (1 - floor) * dark[:, :1]) ** 1.15
    base = np.clip(base, 0, 1)
    out = mesh.color_attributes.new("Color", "FLOAT_COLOR", "CORNER")
    out.data.foreach_set("color", base.reshape(-1))
    mesh.color_attributes.active_color = mesh.color_attributes["Color"]
    mesh.color_attributes.render_color_index = list(mesh.color_attributes).index(mesh.color_attributes["Color"])
    for name in ("shade", "paint"):
        mesh.color_attributes.remove(mesh.color_attributes[name])


if __name__ == "__main__":
    scene = start()
    toys = [f() for f in (santa, snowman, gingerbread, cane, bells, reindeer, stocking)]
    cars = train()
    top = star()
    tree = trunk()
    print("faces", {m.name: len(m.data.polygons) for m in [tree, top, *toys, *cars]})
    if "--look" in sys.argv:
        for i, toy in enumerate(toys):
            toy.location = (-3 + i * 1.0, -4.5, 2.2)
        for i, car in enumerate(cars):
            car.location = (1.8 - i * 1.25, -4.5, 0)
        top.location = (0, 0, 7.1)
        data = bpy.data.lights.new("key", "AREA")
        data.size, data.energy = 5, 1700
        key = bpy.data.objects.new("key", data)
        key.location = (-6, -11, 9)
        key.rotation_euler = (Vector((0, 0, 2.5)) - key.location).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(key)
        scene.world.color = (0.35, 0.28, 0.22)
        box(30, 30, 0.1, "#d9c4a0", at=(0, 0, -0.1))
        shot(sys.argv[sys.argv.index("--look") + 1], (0, -19, 5), (0, 0, 3.4), 27, 900, 900, 24)
    if "--out" in sys.argv:
        folder = sys.argv[sys.argv.index("--out") + 1]
        made = [tree, top, *toys, *cars]
        for one in made:
            one.hide_render = True
        for one in made:
            one.hide_render = False
            shade_in(one, floor=0.35, reach=0.6)
            one.hide_render = True
        bpy.ops.object.select_all(action="DESELECT")
        for one in made:
            one.hide_render = False
            one.select_set(True)
        bpy.ops.export_scene.gltf(filepath=os.path.join(folder, "tree.glb"), use_selection=True, export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_materials="NONE", export_texcoords=False, export_apply=True)
