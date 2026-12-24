"""창밖으로 보이는 눈 오는 밤의 수원화성. python art/blender/night.py night.png"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))

import bpy  # noqa: E402
from kit import *  # noqa: E402, F403

SNOW, STONE, TILE, PILLAR = "#dfe8fb", "#8b8794", "#2c2d3a", "#8a2a26"


def roof(w, d, z, high):
    """네 귀가 들린 기와지붕과 그 위의 눈"""

    def surface(lift, shrink):
        def shape(u, v):
            x, y = u * 2 - 1, v * 2 - 1
            m = max(abs(x), abs(y))
            corner = (abs(x) * abs(y)) ** 3
            top = high * (1 - m) ** 1.35 * 1.0
            flat = min(top, high * 0.62)
            return (x * w / 2 * shrink, y * d / 2 * shrink, z + flat + corner * 0.42 + lift)

        return shape

    ridge = w * 0.4
    return [
        sheet(0, 0, 40, 30, surface(0, 1), TILE, "paint", thick=0.14),
        sheet(0, 0, 40, 30, surface(0.13, 0.94), SNOW, "paint", thick=0.1),
        box(ridge, 0.4, 0.4, TILE, at=(0, 0, z + high * 0.6)),
        box(ridge * 0.96, 0.5, 0.16, SNOW, at=(0, 0, z + high * 0.6 + 0.4), bevel=0.07),
    ]


def pavilion(w, d, z, h, warm):
    parts = [box(w - 0.5, d - 0.5, h, "#ffffff", warm, at=(0, 0, z), bevel=0)]
    n = 7
    for i in range(n):
        x = -w / 2 + 0.2 + i * (w - 0.4) / (n - 1)
        for y in (-d / 2 + 0.2, d / 2 - 0.2):
            parts.append(pipe([(x, y, z), (x, y, z + h)], 0.13, PILLAR, sides=10))
    for k, color in ((0.0, PILLAR), (0.3, "#2f7466"), (h - 0.35, "#2f7466"), (h - 0.12, PILLAR)):
        parts.append(box(w - 0.1, d - 0.1, 0.12, color, at=(0, 0, z + k), bevel=0.02))
    for i in range(n * 3 - 2):
        x = -w / 2 + 0.2 + i * (w - 0.4) / (n * 3 - 3)
        parts.append(box(0.05, d - 0.3, h, "#5c2a20", at=(x, 0, z), bevel=0))
    return parts


def gate(warm, lantern):
    parts = []
    # 성문 받침. 가운데 문은 어둡게 뚫려 보이고 안쪽 불빛이 샌다.
    for row in range(9):
        z = row * 0.42
        x = -6.4 - 0.4 * (row % 2)
        while x < 6.4:
            long = rng.uniform(0.7, 1.3)
            a, b = max(x, -6.4), min(x + long, 6.4)
            x += long
            if b - a < 0.1 or (abs((a + b) / 2) < 1.35 and z < 2.6 - max(0, abs((a + b) / 2) - 0.6)):
                continue
            k = rng.uniform(0.8, 1.15)
            parts.append(box(b - a - 0.04, 3.6, 0.39, [c * k for c in rgb(STONE)], "stone", ((a + b) / 2, 0, z), bevel=0.04))
    parts.append(box(3.4, 1.4, 3.1, "#ffffff", warm, at=(0, 0.9, 0), bevel=0))
    for i in range(13):
        a = i / 12 * math.pi
        parts.append(box(0.46, 0.5, 0.62, [c * rng.uniform(0.95, 1.2) for c in rgb(STONE)], "stone", (math.cos(a) * 1.42, -1.7, 1.15 + math.sin(a) * 1.3), (0, math.pi / 2 - a, 0), bevel=0.05))
    parts.append(box(13.2, 4, 0.35, STONE, "stone", (0, 0, 3.78), bevel=0.05))
    parts.append(box(13.1, 0.5, 0.16, SNOW, at=(0, -1.75, 4.1), bevel=0.07))
    for i in range(13):
        parts.append(box(0.75, 0.4, 0.6, STONE, "stone", (-6.2 + i * 1.03, -1.75, 4.05), bevel=0.05))
        parts.append(box(0.8, 0.45, 0.13, SNOW, at=(-6.2 + i * 1.03, -1.75, 4.62), bevel=0.06))
    parts += pavilion(9.4, 3.2, 4.1, 1.7, warm) + roof(12.6, 5.8, 5.7, 2.0)
    parts += pavilion(7.4, 2.4, 6.9, 1.35, warm) + roof(10.6, 4.9, 8.15, 2.5)
    for x in (-4.6, -2.3, 2.3, 4.6):
        parts.append(ball(0.3, "#ffffff", lantern, (x, -2.6, 5.15), (1, 1, 1.25)))
    # 양옆으로 이어지는 성벽
    for side in (-1, 1):
        for i in range(15):
            x = side * (7.2 + i * 1.5)
            parts.append(box(1.56, 1.6, 2.6 - i * 0.03, [c * rng.uniform(0.8, 1.1) for c in rgb(STONE)], "stone", (x, 0.4, 0), bevel=0.05))
            parts.append(box(1.1, 0.7, 0.7, STONE, "stone", (x, 0, 2.5), bevel=0.05))
            parts.append(box(1.16, 0.76, 0.16, SNOW, at=(x, 0, 3.16), bevel=0.07))
    return parts


def pine(size):
    parts = [lathe([(0, 0), (0.2, 0), (0.14, 1), (0, 1)], "#4a3226", steps=8)]
    for i in range(6):
        k = i / 5
        r, z = 1.35 * (1 - k * 0.8), 0.7 + i * 0.62
        turn = rng.uniform(0, 6)
        wave = lambda a, h, turn=turn: 0.13 * math.sin(a * 9 + turn)  # noqa: E731
        parts.append(lathe([(0.05, z + 0.12), (r, z - 0.12), (r * 0.62, z + 0.4), (0.04, z + 1.1)], "#1f4a45", steps=36, wobble=wave, smooth=180))
        parts.append(lathe([(r * 0.93, z - 0.02), (r * 0.64, z + 0.43), (0.03, z + 1.14)], SNOW, steps=36, wobble=wave, smooth=180))
    for part in parts:
        part.scale = (size,) * 3
    return parts


def house(warm):
    return [
        box(3.4, 2.4, 1.3, "#d9c7a8", bevel=0.03),
        box(0.7, 0.1, 0.75, "#ffffff", warm, at=(-0.9, -1.22, 0.3), bevel=0),
        box(0.7, 0.1, 0.75, "#ffffff", warm, at=(0.8, -1.22, 0.3), bevel=0),
        *roof(4.8, 3.8, 1.25, 1.5),
    ]


if __name__ == "__main__":
    scene = start()
    warm = glowing("warm", rgb("#ff9a45"), 1.05)
    lantern = glowing("lantern", rgb("#ff5a30"), 2.2)
    moon = glowing("moon", rgb("#fff1d0"), 1.1)
    group(gate(warm, lantern), (-9.2, 13, 0), 0.1)
    ground = lambda u, v: ((u - 0.5) * 150, -14 + v * 110, 0.6 * math.sin(u * 21) * math.sin(v * 9) + 9 * max(0, v - 0.35) ** 1.5 * (1 + 0.6 * math.sin(u * 17 + 1)) - 0.4)  # noqa: E731
    sheet(0, 0, 90, 60, ground, SNOW, "paint", thick=0)
    for x, y, size in ((-20.5, 2, 1.7), (-18, 6, 1.3), (-0.6, 1, 1.3), (1.2, 5, 1.9), (4.6, 2.5, 1.2), (16.5, 3, 1.8), (19, 7, 1.4), (13.8, 9, 1.5), (-15.4, -2, 0.9), (8.5, 12, 1.9), (22, 11, 2)):
        group(pine(size), (x, y, -0.2), rng.uniform(0, 6))
    for x, y, turn in ((7.8, 6, 0.3), (13.0, 14, -0.2), (4.6, 17, 0.1), (18.5, 17, 0.35), (10, 22, 0)):
        group(house(warm), (x, y, 0.0), turn)
    ball(1.9, "#ffffff", moon, (-19, 80, 33.5))
    for _ in range(420):
        y = rng.uniform(-9, 14)
        ball(rng.uniform(0.03, 0.07), "#ffffff", glowing("flake", (0.8, 0.88, 1), 0.9) if not bpy.data.materials.get("flake") else bpy.data.materials["flake"], (rng.uniform(-24, 24), y, rng.uniform(0, 17)), detail=6)
    sun = bpy.data.lights.new("moonlight", "SUN")
    sun.color, sun.energy, sun.angle = rgb("#a9c0ff"), 1.5, 0.1
    beam = bpy.data.objects.new("moonlight", sun)
    beam.rotation_euler = (0.85, 0.35, 0.3)
    scene.collection.objects.link(beam)
    scene.world.use_nodes = True
    nodes, links = scene.world.node_tree.nodes, scene.world.node_tree.links
    where = nodes.new("ShaderNodeTexCoord")
    split = nodes.new("ShaderNodeSeparateXYZ")
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (*rgb("#5f7fc4"), 1)
    ramp.color_ramp.elements[1].color = (*rgb("#14265e"), 1)
    ramp.color_ramp.elements[1].position = 0.5
    links.new(where.outputs["Generated"], split.inputs[0])
    links.new(split.outputs["Z"], ramp.inputs[0])
    links.new(ramp.outputs[0], nodes["Background"].inputs[0])
    nodes["Background"].inputs[1].default_value = 0.75
    scene.render.film_transparent = False
    shot(sys.argv[1], (0, -31, 6), (0, 10, 7.4), 29.5, 200, 100, 1)
    camera = scene.camera
    camera.data.dof.use_dof = True
    camera.data.dof.focus_distance = 43
    camera.data.dof.aperture_fstop = 0.35
    # 창 하나가 3.1 x 4.7이고 두 창을 나란히 둔다
    shot(sys.argv[1], (0, -31, 6), (0, 10, 7.4), 29.5, 1012, 768, 40)
