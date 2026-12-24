# 3D 방 만들기

첫 화면의 방, 벽 보드, 트리 장식은 Blender 파이썬(`bpy`)으로 만듭니다. 방의 빛과 그림자는 미리 계산해 그림에 담기 때문에, 화면에서는 가볍게 그려집니다. 외부 모델이나 그림은 쓰지 않았습니다.

| 파일 | 하는 일 |
| --- | --- |
| `kit.py` | 상자, 공, 천처럼 함께 쓰는 모양과 재질 |
| `night.py` | 창밖의 눈 덮인 수원화성 그림(`night.png`) |
| `room.py` | 방, 가구, 벽 보드. `--look`은 시험 사진, `--bake`는 빛 굽기 |
| `tree.py` | 트리 장식, 별, 기차 |
| `gift.py` | 처음 들어올 때 열리는 선물 상자와 뚜껑 그림 |
| `finish.py` | 구운 빛의 잡티를 지우고 webp로 저장 |

```bash
uv venv --python 3.13 .venv && uv pip install bpy pyoidn scipy pillow
SAMPLES=16 python room.py --bake 결과폴더      # 4코어에서 약 20분
python tree.py --out 결과폴더
python gift.py ../../src/room/assets
python finish.py 결과폴더 ../../src/room/assets
npx @gltf-transform/cli optimize 결과폴더/room.glb ../../src/room/assets/room.glb --compress meshopt --simplify false --flatten false --join false --instance false --palette false
```

`tree.glb`도 마지막 명령과 같은 방법으로 줄입니다. 한 부분만 다시 구우려면 `ONLY=boards`처럼 이름을 줍니다.
보드의 크기와 위치를 바꾸면 `src/room/room.ts`의 `BOARDS`와 `src/index.css`의 `.board`도 함께 고칩니다. 창을 옮기면 `room.ts`의 `WINDOWS`도 고칩니다.
