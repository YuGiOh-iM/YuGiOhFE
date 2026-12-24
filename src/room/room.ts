import * as THREE from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import boardsUrl from './assets/boards.webp'
import floorUrl from './assets/floor.webp'
import nightUrl from './assets/night.webp'
import roomUrl from './assets/room.glb?url'
import rugUrl from './assets/rug.webp'
import shellUrl from './assets/shell.webp'
import thingsUrl from './assets/things.webp'
import { type CityShape, wallMap } from './map'
import { lightTexture } from './ornament'
import type { Random } from './random'

/** 방에서 볼 곳. 트리, 예산 검토 보드, 축제 기획 보드 */
export type View = 'tree' | 'budget' | 'plan'

/** art/blender/finish.py가 전등 둘레까지 담으려고 나눠 둔 밝기를 되돌린다. */
const GAIN = 2
const TURN = -0.38
/** 두 벽이 만나는 구석. art/blender/room.py의 X0, Y0와 같다. */
const CORNER = { x: -7.2, z: -7 }
const PANE = { width: 3.1, height: 4.7, y: 5.05 }

/** 보드 안쪽의 가운데와 높이. art/blender/room.py의 board()와 같다. */
export const BOARD_HEIGHT = 4.6
const BOARD_WIDTH = 9.6
export const BOARDS = {
  budget: { at: new THREE.Vector3(CORNER.x + 21.7, 4.5, CORNER.z + 0.24), turn: 0 },
  plan: { at: new THREE.Vector3(CORNER.x + 0.24, 4.5, CORNER.z + 15.4), turn: Math.PI / 2 },
} as const

export const loadModel = async (url: string) => {
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url)
  // 다른 곳으로 옮겨 단 뒤에도 찾을 수 있게 이름표를 따로 만들어 둔다
  const named = new Map<string, THREE.Object3D>()
  scene.traverse((part) => named.set(part.name, part))
  return (name: string) => named.get(name) as THREE.Mesh<THREE.BufferGeometry>
}

const loadPicture = async (url: string) => {
  const texture = await new THREE.TextureLoader().loadAsync(url)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** 창밖에 내리는 눈 */
function snowfall(random: Random) {
  const { width, height } = PANE
  const flakes = new Float32Array(90 * 3)
  for (let i = 0; i < flakes.length; i += 3)
    flakes.set([random(-width / 2, width / 2), random(-height / 2, height / 2), random(0.005, 0.02)], i)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(flakes, 3))
  const snow = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ size: 0.1, map: lightTexture(), transparent: true, opacity: 0.9, depthWrite: false }),
  )
  const fall = (delta: number) => {
    const at = geometry.getAttribute('position')
    for (let i = 0; i < at.count; i++) {
      const y = at.getY(i) - delta * (0.3 + (i % 5) * 0.08)
      at.setY(i, y < -height / 2 ? height / 2 : y)
    }
    at.needsUpdate = true
  }
  return { snow, fall }
}

/** 구운 러그 위에 털을 심는다. 털 색은 그 자리에 구운 빛을 그대로 따른다. */
function rugWool(rug: THREE.Mesh<THREE.BufferGeometry>, picture: THREE.Texture, random: Random) {
  const COUNT = 11000
  const canvas = document.createElement('canvas')
  const { width, height } = picture.image as HTMLImageElement
  canvas.width = width
  canvas.height = height
  const pen = canvas.getContext('2d', { willReadFrequently: true })!
  pen.drawImage(picture.image as HTMLImageElement, 0, 0)
  const pixels = pen.getImageData(0, 0, width, height).data

  const blades: number[] = []
  const shades: number[] = []
  for (let i = 0; i < 6; i++) {
    const angle = i * 2.4
    const [x, z] = [Math.cos(angle), Math.sin(angle)]
    const lean = 0.06 + (i % 3) * 0.022
    blades.push(-z * 0.026, 0, x * 0.026, z * 0.026, 0, -x * 0.026, x * lean, 0.085 + (i % 2) * 0.03, z * lean)
    shades.push(0.74, 0.74, 0.74, 0.74, 0.74, 0.74, 1.12, 1.12, 1.12)
  }
  const tuft = new THREE.BufferGeometry()
  tuft.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3))
  tuft.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3))
  const wool = new THREE.InstancedMesh(
    tuft,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
    COUNT,
  )

  // 윗면의 삼각형에서 넓이에 맞춰 자리를 고른다
  rug.updateMatrixWorld()
  const at = rug.geometry.getAttribute('position')
  const uv = rug.geometry.getAttribute('uv')
  const index = rug.geometry.index!
  const corner = (i: number) => new THREE.Vector3().fromBufferAttribute(at, i).applyMatrix4(rug.matrix)
  const faces: { ids: number[]; points: THREE.Vector3[]; until: number }[] = []
  let total = 0
  for (let i = 0; i < index.count; i += 3) {
    const ids = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    const points = ids.map(corner)
    if (points.some((point) => point.y < 0.05)) continue
    total += new THREE.Triangle(points[0], points[1], points[2]).getArea()
    faces.push({ ids, points, until: total })
  }
  const placer = new THREE.Object3D()
  const color = new THREE.Color()
  const spot = new THREE.Vector2()
  for (let i = 0; i < COUNT; i++) {
    const pick = random(0, total)
    const face = faces.find(({ until }) => until >= pick) ?? faces[0]!
    const a = Math.sqrt(random())
    const b = random()
    const share = [1 - a, a * (1 - b), a * b]
    placer.position.set(0, 0, 0)
    spot.set(0, 0)
    share.forEach((part, k) => {
      placer.position.addScaledVector(face.points[k]!, part)
      spot.x += uv.getX(face.ids[k]!) * part
      spot.y += uv.getY(face.ids[k]!) * part
    })
    placer.rotation.y = random(0, 6.28)
    placer.scale.setScalar(random(0.8, 1.25))
    placer.updateMatrix()
    wool.setMatrixAt(i, placer.matrix)
    const p = (Math.min(height - 1, Math.floor(spot.y * height)) * width + Math.floor(spot.x * width)) * 4
    color.setRGB(pixels[p]! / 255, pixels[p + 1]! / 255, pixels[p + 2]! / 255, THREE.SRGBColorSpace)
    wool.setColorAt(i, color.multiplyScalar(GAIN))
  }
  return wool
}

/** 난롯불. 바닥을 붙잡고 위로만 일렁이게 한다. */
function flame(mesh: THREE.Mesh<THREE.BufferGeometry>) {
  const box = new THREE.Box3().setFromObject(mesh)
  const at = mesh.geometry.getAttribute('position')
  const colors = new Float32Array(at.count * 3)
  const point = new THREE.Vector3()
  const color = new THREE.Color()
  for (let i = 0; i < at.count; i++) {
    const high = (point.fromBufferAttribute(at, i).applyMatrix4(mesh.matrix).y - box.min.y) / (box.max.y - box.min.y)
    color.setRGB(2.9, 1.75 * (1 - high) + 0.42, 0.6 * (1 - high) ** 2 + 0.05).toArray(colors, i * 3)
  }
  mesh.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  mesh.material = new THREE.MeshBasicMaterial({ vertexColors: true })
  const pivot = new THREE.Group()
  pivot.position.set((box.min.x + box.max.x) / 2, box.min.y, (box.min.z + box.max.z) / 2)
  mesh.position.sub(pivot.position)
  pivot.add(mesh)
  return pivot
}

/** Blender에서 빛까지 구워 둔 방을 불러온다. */
export async function loadRoom(cities: CityShape[], festive: ReadonlySet<string>, random: Random) {
  const [pick, night, floor, shell, boards, things, rug] = await Promise.all([
    loadModel(roomUrl),
    ...[nightUrl, floorUrl, shellUrl, boardsUrl, thingsUrl, rugUrl].map(loadPicture),
  ] as const)
  const group = new THREE.Group()
  group.rotation.y = TURN
  for (const [name, map] of Object.entries({ floor, shell, boards, things, rug })) {
    map!.flipY = false
    const mesh = pick(name)
    mesh.material = new THREE.MeshBasicMaterial({ map: map!, color: new THREE.Color().setScalar(GAIN) })
    group.add(mesh)
  }
  group.add(rugWool(pick('rug'), rug!, random))
  const glow = pick('glow')
  glow.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.1, 1.2) })
  group.add(glow)
  const flames = [0, 1, 2, 3, 4].map((i) => flame(pick(`flame-${i}`)))
  group.add(...flames)

  const falls = [0, 1].map((half) => {
    const pane = new THREE.PlaneGeometry(PANE.width, PANE.height)
    const uv = pane.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + half) / 2)
    const view = new THREE.Mesh(pane, new THREE.MeshBasicMaterial({ map: night! }))
    const { snow, fall } = snowfall(random)
    view.add(snow)
    if (half) view.position.set(CORNER.x + 3.2, PANE.y, CORNER.z + 0.012)
    else {
      view.position.set(CORNER.x + 0.012, PANE.y, CORNER.z + 3.7)
      view.rotation.y = Math.PI / 2
    }
    group.add(view)
    return fall
  })
  const map = wallMap(cities, festive)
  map.paper.position.set(CORNER.x + 13.4, 6.45, CORNER.z + 0.1)
  group.add(map.paper)

  // 방을 둘러보다가 보드를 눌러도 그 화면으로 갈 수 있게 보이지 않는 판을 댄다
  const doors = (['budget', 'plan'] as const).map((view) => {
    const door = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_WIDTH, BOARD_HEIGHT))
    door.position.copy(BOARDS[view].at)
    door.rotation.y = BOARDS[view].turn
    door.visible = false
    door.userData.view = view
    group.add(door)
    return door
  })

  return {
    group,
    /** 광선이 닿은 보드. 다른 것에 가린 보드도 고르므로 트리 장식을 먼저 살핀다. */
    boardAt: (ray: THREE.Raycaster) => ray.intersectObjects(doors)[0]?.object.userData.view as 'budget' | 'plan' | undefined,
    showCity: map.show,
    /** 창밖의 눈과 난롯불을 움직인다. */
    move(seconds: number, delta: number) {
      for (const fall of falls) fall(delta)
      flames.forEach((one, i) => {
        const beat = Math.sin(seconds * (6.1 + i * 1.3) + i * 2) + 0.6 * Math.sin(seconds * (10.7 + i) + i)
        one.scale.set(1 - beat * 0.03, 1 + beat * 0.09, 1)
        one.rotation.z = Math.sin(seconds * (3.1 + i * 0.7) + i) * 0.05
      })
    },
  }
}
