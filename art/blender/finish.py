"""구운 빛의 잡티를 지우고 색과 곱해 webp로 저장한다. python art/blender/finish.py 폴더 저장할곳"""

import os
import sys

import numpy as np
import pyoidn
from PIL import Image
from scipy.ndimage import distance_transform_edt

source, target = sys.argv[1:3]
# 화면에서는 밝기를 이만큼 다시 곱해 전등 둘레가 하얗게 잘리지 않게 한다 (src/room/room.ts의 GAIN)
GAIN = 2.0


def spread(pixels, filled):
    """조각 바깥을 가장 가까운 칸의 색으로 채운다."""
    at = distance_transform_edt(~filled, return_distances=False, return_indices=True)
    return pixels[tuple(at)]


def calm(light):
    device = pyoidn.Device()
    device.commit()
    out = np.zeros_like(light)
    lightmap = pyoidn.Filter(device, pyoidn.OIDN_FILTER_TYPE_RT_LIGHTMAP)
    lightmap.set_image(pyoidn.OIDN_IMAGE_COLOR, light, pyoidn.OIDN_FORMAT_FLOAT3, light.shape[1], light.shape[0])
    lightmap.set_image(pyoidn.OIDN_IMAGE_OUTPUT, out, pyoidn.OIDN_FORMAT_FLOAT3, light.shape[1], light.shape[0])
    lightmap.commit()
    lightmap.execute()
    return out


for file in sorted(os.listdir(source)):
    if not file.endswith(".npz"):
        continue
    name = file[:-4]
    baked = np.load(os.path.join(source, file))
    filled = baked["color"][..., 3] > 0.5
    light = np.ascontiguousarray(spread(baked["light"][..., :3], filled))
    color = spread(baked["color"][..., :3], filled)
    shine = spread(baked["shine"][..., :3], filled)
    out = np.clip((calm(light) * color + shine) / GAIN, 0, 1)
    out = np.where(out <= 0.0031308, out * 12.92, 1.055 * out ** (1 / 2.4) - 0.055)
    image = Image.fromarray((out[::-1] * 255 + 0.5).astype(np.uint8))
    path = os.path.join(target, name + ".webp")
    image.save(path, quality=84, method=5)
    # 휴대폰에서 쓸 절반 크기. src/room/assets.ts에서 고른다
    if max(image.size) >= 2048:
        half = image.resize((image.width // 2, image.height // 2), Image.LANCZOS)
        half.save(os.path.join(target, name + "-small.webp"), quality=82, method=6)
    print(name, image.size, round(filled.mean(), 2), os.path.getsize(path) // 1024, "KB")
