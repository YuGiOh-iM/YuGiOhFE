"""Blender로 첫 화면의 방을 만들 때 함께 쓰는 도구. 단위와 자리는 src/room과 같고 위쪽이 z다."""

import math
import random

import addon_utils
import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

rng = random.Random(7)


def start():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    addon_utils.enable("cycles", default_set=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.cycles.sample_clamp_indirect = 4
    scene.world = bpy.data.worlds.new("world")
    return scene


def rgb(code):
    """#rrggbb를 선형 색으로 바꾼다."""
    values = [int(code[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in values]


# ---- 재질 ----


def material(name, build=None, roughness=0.7):
    """모서리마다 칠한 색(paint)을 바탕으로 쓰고, build가 무늬를 얹는다."""
    made = bpy.data.materials.get(name)
    if made:
        return made
    made = bpy.data.materials.new(name)
    made.use_nodes = True
    nodes, links = made.node_tree.nodes, made.node_tree.links
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Specular IOR Level"].default_value = 0.2
    paint = nodes.new("ShaderNodeAttribute")
    paint.attribute_name = "paint"
    color = paint.outputs["Color"]
    if build:
        color = build(nodes, links, color, shader)
    links.new(color, shader.inputs["Base Color"])
    return made


def shade(nodes, links, color, factor, dark, light):
    """무늬 값(0~1)을 밝기로 바꿔 색에 곱한다."""
    ramp = nodes.new("ShaderNodeMapRange")
    ramp.inputs["To Min"].default_value = dark
    ramp.inputs["To Max"].default_value = light
    links.new(factor, ramp.inputs["Value"])
    mix = nodes.new("ShaderNodeVectorMath")
    mix.operation = "SCALE"
    links.new(color, mix.inputs[0])
    links.new(ramp.outputs[0], mix.inputs["Scale"])
    return mix.outputs[0]


def noise(nodes, links, scale, detail=4, distortion=0.0):
    where = nodes.new("ShaderNodeNewGeometry")
    stretch = nodes.new("ShaderNodeVectorMath")
    stretch.operation = "MULTIPLY"
    stretch.inputs[1].default_value = scale
    links.new(where.outputs["Position"], stretch.inputs[0])
    made = nodes.new("ShaderNodeTexNoise")
    made.inputs["Scale"].default_value = 1
    made.inputs["Detail"].default_value = detail
    made.inputs["Distortion"].default_value = distortion
    links.new(stretch.outputs[0], made.inputs["Vector"])
    return made.outputs[0]


def bump(nodes, links, height, shader, strength, distance=0.05):
    made = nodes.new("ShaderNodeBump")
    made.inputs["Strength"].default_value = strength
    made.inputs["Distance"].default_value = distance
    links.new(height, made.inputs["Height"])
    links.new(made.outputs[0], shader.inputs["Normal"])


def grained(scale):
    def build(nodes, links, color, shader):
        wide = noise(nodes, links, scale, 5, 1.2)
        fine = noise(nodes, links, [s * 5 for s in scale], 3)
        bump(nodes, links, wide, shader, 0.25)
        return shade(nodes, links, shade(nodes, links, color, wide, 0.45, 1.5), fine, 0.8, 1.2)

    return build


def woven(size, depth=0.35):
    def build(nodes, links, color, shader):
        thread = noise(nodes, links, [size] * 3, 2)
        bump(nodes, links, thread, shader, depth, 0.02)
        soft = noise(nodes, links, [1.4] * 3, 3)
        return shade(nodes, links, shade(nodes, links, color, thread, 0.72, 1.28), soft, 0.85, 1.15)

    return build


def plastered(nodes, links, color, shader):
    rough = noise(nodes, links, [3] * 3, 6)
    bump(nodes, links, rough, shader, 0.12, 0.06)
    return shade(nodes, links, color, rough, 0.88, 1.12)


def chalky(nodes, links, color, shader):
    wiped = noise(nodes, links, [0.5, 0.35, 1.3], 6, 1.5)
    dust = noise(nodes, links, [2.2, 1.2, 6], 4)
    return shade(nodes, links, shade(nodes, links, color, wiped, 0.62, 1.42), dust, 0.88, 1.12)


def look(name):
    return {
        "paint": lambda: material("paint"),
        "plaster": lambda: material("plaster", plastered),
        "wood-x": lambda: material("wood-x", grained([0.7, 9, 9])),
        "wood-y": lambda: material("wood-y", grained([9, 0.7, 9])),
        "wood-z": lambda: material("wood-z", grained([9, 9, 0.7])),
        "cloth": lambda: material("cloth", woven(26)),
        "felt": lambda: material("felt", woven(16, 0.15)),
        "wool": lambda: material("wool", woven(11, 0.7)),
        "chalk": lambda: material("chalk", chalky),
        "stone": lambda: material("stone", woven(5, 0.5)),
    }[name]()


def glowing(name, color, strength):
    made = bpy.data.materials.new(name)
    made.use_nodes = True
    shader = made.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Emission Color"].default_value = (*color, 1)
    shader.inputs["Emission Strength"].default_value = strength
    return made


# ---- 모양 ----


def paint(mesh, color):
    layer = mesh.color_attributes.get("paint") or mesh.color_attributes.new("paint", "FLOAT_COLOR", "CORNER")
    layer.data.foreach_set("color", np.tile([*color, 1.0], len(mesh.loops)))


def finish(bm, color, kind="paint", at=(0, 0, 0), turn=(0, 0, 0), size=1, smooth=50, name="part"):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.shade_smooth()
    if smooth < 180:
        mesh.set_sharp_from_angle(angle=math.radians(smooth))
    paint(mesh, rgb(color) if isinstance(color, str) else color)
    mesh.materials.append(look(kind) if isinstance(kind, str) else kind)
    made = bpy.data.objects.new(name, mesh)
    made.location = at
    made.rotation_euler = turn
    made.scale = (size,) * 3 if isinstance(size, (int, float)) else size
    bpy.context.scene.collection.objects.link(made)
    return made


def box(w, d, h, color, kind="paint", at=(0, 0, 0), turn=(0, 0, 0), bevel=0.03, segments=2):
    """at은 바닥 가운데"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((w, d, h, 1)))
    bevel = min(bevel, w * 0.45, d * 0.45, h * 0.45)
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=segments, affect="EDGES", profile=0.5)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, h / 2))
    return finish(bm, color, kind, at, turn)


def ball(r, color, kind="paint", at=(0, 0, 0), size=1, turn=(0, 0, 0), detail=24):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=detail, v_segments=max(6, detail * 2 // 3), radius=r)
    return finish(bm, color, kind, at, turn, size, 180)


def lathe(profile, color, kind="paint", at=(0, 0, 0), turn=(0, 0, 0), steps=32, wobble=None, smooth=50):
    """(반지름, 높이) 점들을 z축으로 돌린다."""
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        ring = []
        for i in range(steps):
            a = i / steps * math.tau
            k = r * (1 + (wobble(a, z) if wobble else 0))
            ring.append(bm.verts.new((math.cos(a) * k, math.sin(a) * k, z)))
        rings.append(ring)
    for low, high in zip(rings, rings[1:]):
        for i in range(steps):
            j = (i + 1) % steps
            bm.faces.new((low[i], low[j], high[j], high[i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.dissolve_degenerate(bm, dist=1e-5, edges=bm.edges)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish(bm, color, kind, at, turn, smooth=smooth)


def pipe(points, r, color, kind="paint", at=(0, 0, 0), turn=(0, 0, 0), sides=10, closed=False, caps=True):
    """점들을 따라가는 둥근 관. r은 숫자이거나 0~1 위치의 함수"""
    points = [Vector(p) for p in points]
    bm = bmesh.new()
    rings = []
    n = len(points)
    up = None
    for i, p in enumerate(points):
        ahead = points[(i + 1) % n] if closed or i < n - 1 else p
        behind = points[i - 1] if closed or i else p
        along = (ahead - behind).normalized()
        if up is None:
            up = Vector((0, 0, 1)) if abs(along.z) < 0.9 else Vector((1, 0, 0))
        side = along.cross(up).normalized()
        up = side.cross(along).normalized()
        k = r(i / max(1, n - 1)) if callable(r) else r
        rings.append(
            [bm.verts.new(p + (side * math.cos(a) + up * math.sin(a)) * k) for a in (j / sides * math.tau for j in range(sides))]
        )
    pairs = list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if closed else [])
    for low, high in pairs:
        for i in range(sides):
            j = (i + 1) % sides
            bm.faces.new((low[i], low[j], high[j], high[i]))
    if caps and not closed:
        bm.faces.new(rings[0])
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish(bm, color, kind, at, turn, smooth=60)


def pillow(w, d, h, color, kind="cloth", at=(0, 0, 0), turn=(0, 0, 0), power=4.5, sag=0.0, detail=18):
    """모서리가 둥글게 부푼 방석. at은 가운데"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=detail, use_grid_fill=True)
    for v in bm.verts:
        p = v.co
        k = (abs(p.x) ** power + abs(p.y) ** power + abs(p.z) ** power) ** (-1 / power)
        p *= k
        p.z *= 1 + 0.12 * (1 - p.x * p.x) * (1 - p.y * p.y)
        if p.z > 0:
            p.z -= sag * math.exp(-(p.x**2 + p.y**2) * 3)
        v.co = (p.x * w / 2, p.y * d / 2, p.z * h / 2)
    return finish(bm, color, kind, at, turn, smooth=180)


def sheet(w, h, nx, ny, shape, color, kind="cloth", at=(0, 0, 0), turn=(0, 0, 0), thick=0.03):
    """shape(u, v)가 돌려준 자리에 천을 펼친다. u와 v는 0~1"""
    bm = bmesh.new()
    grid = [[bm.verts.new(shape(i / nx, j / ny)) for i in range(nx + 1)] for j in range(ny + 1)]
    for j in range(ny):
        for i in range(nx):
            bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    if thick:
        bmesh.ops.solidify(bm, geom=bm.faces[:] + bm.edges[:] + bm.verts[:], thickness=thick)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish(bm, color, kind, at, turn, smooth=180)


def group(parts, at=(0, 0, 0), turn=0.0, size=1.0):
    """모은 것들을 한꺼번에 옮긴다."""
    move = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Scale(size, 4)
    for part in parts:
        part.matrix_world = move @ part.matrix_basis
        part.matrix_basis = part.matrix_world.copy()
    return parts


def join(parts, name):
    bpy.ops.object.select_all(action="DESELECT")
    for part in parts:
        part.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    made = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    made.name = made.data.name = name
    return made


def shot(path, eye, target, lens=30, width=960, height=540, samples=32):
    """확인용 그림"""
    scene = bpy.context.scene
    camera = bpy.data.objects.get("camera")
    if not camera:
        camera = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
        scene.collection.objects.link(camera)
    camera.data.angle_y = math.radians(lens)
    camera.data.sensor_fit = "VERTICAL"
    camera.location = eye
    camera.rotation_euler = (Vector(target) - Vector(eye)).to_track_quat("-Z", "Y").to_euler()
    scene.camera = camera
    scene.cycles.samples = samples
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.filepath = path
    scene.view_settings.view_transform = "Standard"
    bpy.ops.render.render(write_still=True)
