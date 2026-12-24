import * as THREE from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MODELS, PICTURES, takeFile } from './assets'
import { type CityShape, wallMap } from './map'
import { lightTexture } from './ornament'
import { pause } from './pause'
import { boardMarquee } from './marquee'
import type { Random } from './random'
import { boardSigns } from './signs'

/** 방에서 볼 곳. 트리, 예산 검토 보드, 축제 기획 보드 */
export type View = 'tree' | 'budget' | 'plan'

/** art/blender/finish.py가 전등 둘레까지 담으려고 나눠 둔 밝기를 되돌린다. */
const GAIN = 2
const TURN = -0.38
/** 두 벽이 만나는 구석. art/blender/room.py의 X0, Y0와 같다. */
const CORNER = { x: -7.2, z: -7 }
const SIZE = { x: 28, z: 22, high: 9.3 }
const PANE = { width: 3.1, height: 4.7, y: 5.05 }

/** 창이 난 자리. art/blender/room.py의 window()와 같다. */
const WINDOWS = [
  { side: 'back', along: 3.2, half: 1 },
  { side: 'left', along: 3.7, half: 0 },
  { side: 'front', along: 3.4, half: 0 },
  { side: 'front', along: 11, half: 1 },
  { side: 'front', along: 19.6, half: 0 },
  { side: 'right', along: 3.4, half: 0 },
  { side: 'right', along: 10.6, half: 1 },
  { side: 'right', along: 17.6, half: 0 },
] as const

/** 보드 안쪽의 가운데와 높이. art/blender/room.py의 board()와 같다. */
export const BOARD_HEIGHT = 4.6
const BOARD_WIDTH = 9.6
export const BOARDS = {
  budget: { at: new THREE.Vector3(CORNER.x + 21.7, 4.5, CORNER.z + 0.24), turn: 0 },
  plan: { at: new THREE.Vector3(CORNER.x + 0.24, 4.5, CORNER.z + 15.4), turn: Math.PI / 2 },
} as const

export const loadModel = async (url: string) => {
  const file = await (await takeFile(url)).arrayBuffer()
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file, '')
  // 다른 곳으로 옮겨 단 뒤에도 찾을 수 있게 이름표를 따로 만들어 둔다
  const named = new Map<string, THREE.Object3D>()
  scene.traverse((part) => named.set(part.name, part))
  return (name: string) => named.get(name) as THREE.Mesh<THREE.BufferGeometry>
}

/** 큰 그림은 화면이 멈추지 않게 따로 풀어 둔다. 이렇게 푼 그림은 나중에 뒤집을 수 없어 여기서 방향을 정한다. */
const loadPicture = async (url: string, flipped = false) => {
  const image = await createImageBitmap(await takeFile(url), {
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
    imageOrientation: flipped ? 'flipY' : 'from-image',
  })
  const texture = new THREE.Texture(image)
  texture.flipY = false
  texture.needsUpdate = true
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
  const image = picture.image as ImageBitmap
  const { width, height } = image
  canvas.width = width
  canvas.height = height
  const pen = canvas.getContext('2d', { willReadFrequently: true })!
  pen.drawImage(image, 0, 0)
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

/**
 * 카메라가 벽 밖으로 나가면 그 벽과 앞의 가구를 감춰, 어느 쪽에서도 트리가 보이게 한다.
 * near는 그 벽의 것으로 보는 거리, 값은 벽에서 방 안쪽으로 잰 거리다.
 */
const SIDES = {
  back: { near: 2.1, inside: (at: THREE.Vector3) => at.z - CORNER.z },
  left: { near: 2.1, inside: (at: THREE.Vector3) => at.x - CORNER.x },
  front: { near: 4.6, inside: (at: THREE.Vector3) => CORNER.z + SIZE.z - at.z },
  right: { near: 4.6, inside: (at: THREE.Vector3) => CORNER.x + SIZE.x - at.x },
  top: { near: 0.6, inside: (at: THREE.Vector3) => SIZE.high - at.y },
} as const
type Wall = keyof typeof SIDES
const WALLS = Object.keys(SIDES) as Wall[]
/** seat은 벽에서 떨어진 안락의자와 탁자, lamp는 축제 기획 보드 옆의 등이다. 카메라가 가까이 서면 앞을 가려 감춘다. */
type Side = Wall | 'seat' | 'lamp'
const SIDE_NAMES: Side[] = [...WALLS, 'seat', 'lamp']
const SEAT = new THREE.Vector2(8.6, -1.9).normalize()
const LAMP = { x: CORNER.x + 1.6, z: CORNER.z + 20.4 }
const fromLamp = (at: THREE.Vector3) => Math.hypot(at.x - LAMP.x, at.z - LAMP.z)
const isClear = (side: Side, eye: THREE.Vector3) => {
  if (side === 'seat') return (eye.x * SEAT.x + eye.z * SEAT.y) / Math.hypot(eye.x, eye.z) < 0.78
  if (side === 'lamp') return fromLamp(eye) > 15
  return SIDES[side].inside(eye) > (side === 'top' ? 0.3 : SIDES[side].near + 0.4)
}

/** 한 덩어리로 구운 것을 벽마다 나눈다. 꼭짓점과 그림은 함께 쓴다. */
function splitBySide(mesh: THREE.Mesh<THREE.BufferGeometry>) {
  mesh.updateMatrix()
  const at = mesh.geometry.getAttribute('position')
  const index = mesh.geometry.index!
  const corners = Array.from({ length: at.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(at, i).applyMatrix4(mesh.matrix))
  const parts = new Map<Side | 'middle', number[]>()
  const center = new THREE.Vector3()
  for (let i = 0; i < index.count; i += 3) {
    const ids = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    center.set(0, 0, 0)
    for (const id of ids) center.addScaledVector(corners[id]!, 1 / 3)
    const side =
      (fromLamp(center) < 1.05 && 'lamp') ||
      (WALLS.find((name) => SIDES[name].inside(center) < SIDES[name].near) ??
      (Math.hypot(center.x, center.z) > 5.6 ? 'seat' : 'middle'))
    const list = parts.get(side)
    if (list) list.push(...ids)
    else parts.set(side, ids)
  }
  return [...parts].map(([side, ids]) => {
    const geometry = new THREE.BufferGeometry()
    for (const [name, attribute] of Object.entries(mesh.geometry.attributes)) geometry.setAttribute(name, attribute)
    geometry.setIndex(ids)
    const part = new THREE.Mesh(geometry, (mesh.material as THREE.Material).clone())
    part.applyMatrix4(mesh.matrix)
    return [side, part] as const
  })
}

/** Blender에서 빛까지 구워 둔 방을 불러온다. */
export async function loadRoom(cities: CityShape[], festive: ReadonlySet<string>, random: Random) {
  const [signs, pick, night, floor, shell, boards, things, rug] = await Promise.all([
    boardSigns(BOARD_WIDTH, BOARD_HEIGHT),
    loadModel(MODELS.room),
    loadPicture(PICTURES.night, true),
    loadPicture(PICTURES.floor),
    loadPicture(PICTURES.shell),
    loadPicture(PICTURES.boards),
    loadPicture(PICTURES.things),
    loadPicture(PICTURES.rug),
  ])
  const group = new THREE.Group()
  group.rotation.y = TURN
  const sides = Object.fromEntries(SIDE_NAMES.map((name) => [name, new THREE.Group()])) as Record<Side, THREE.Group>
  group.add(...Object.values(sides))
  const addSplit = (mesh: THREE.Mesh<THREE.BufferGeometry>) => {
    for (const [side, part] of splitBySide(mesh)) (side === 'middle' ? group : sides[side]).add(part)
  }
  for (const [name, map] of Object.entries({ floor, shell, boards, things, rug })) {
    const mesh = pick(name)
    mesh.material = new THREE.MeshBasicMaterial({ map, color: new THREE.Color().setScalar(GAIN) })
    if (name === 'floor' || name === 'rug') group.add(mesh)
    else addSplit(mesh)
    await pause()
  }
  group.add(rugWool(pick('rug'), rug, random))
  await pause()
  const glow = pick('glow')
  glow.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.1, 1.2) })
  addSplit(glow)
  const flames = [0, 1, 2, 3, 4].map((i) => flame(pick(`flame-${i}`)))
  sides.back.add(...flames)

  // 창밖 풍경은 한 그림을 반씩 나눠 이웃한 두 창에 건다
  const falls = WINDOWS.map(({ side, along, half }) => {
    const pane = new THREE.PlaneGeometry(PANE.width, PANE.height)
    const uv = pane.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + half) / 2)
    const view = new THREE.Mesh(pane, new THREE.MeshBasicMaterial({ map: night }))
    const { snow, fall } = snowfall(random)
    view.add(snow)
    const edge = 0.012
    if (side === 'back') view.position.set(CORNER.x + along, PANE.y, CORNER.z + edge)
    else if (side === 'left') view.position.set(CORNER.x + edge, PANE.y, CORNER.z + along)
    else if (side === 'front') view.position.set(CORNER.x + along, PANE.y, CORNER.z + SIZE.z - edge)
    else view.position.set(CORNER.x + SIZE.x - edge, PANE.y, CORNER.z + along)
    view.rotation.y = { back: 0, left: Math.PI / 2, front: Math.PI, right: -Math.PI / 2 }[side]
    sides[side].add(view)
    return fall
  })
  const map = wallMap(cities, festive)
  map.paper.position.set(CORNER.x + 13.4, 6.45, CORNER.z + 0.1)
  sides.back.add(map.paper)

  const marquees = { budget: boardMarquee(BOARD_WIDTH, BOARD_HEIGHT), plan: boardMarquee(BOARD_WIDTH, BOARD_HEIGHT) }
  // 방을 둘러보다가 보드를 눌러도 그 화면으로 갈 수 있게 보이지 않는 판을 댄다
  const doors = (['budget', 'plan'] as const).map((view) => {
    const door = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_WIDTH, BOARD_HEIGHT))
    door.position.copy(BOARDS[view].at)
    door.rotation.y = BOARDS[view].turn
    door.visible = false
    door.userData.view = view
    group.add(door)
    const sign = signs[view]
    sign.position.copy(door.position)
    sign.rotation.copy(door.rotation)
    sign.translateZ(0.02)
    const bulbs = marquees[view].mesh
    bulbs.position.copy(door.position)
    bulbs.rotation.copy(door.rotation)
    sides[view === 'budget' ? 'back' : 'left'].add(sign, bulbs)
    return door
  })

  // 감추는 중인 벽은 서서히 비친다
  const shown = new Map(SIDE_NAMES.map((name) => [name, 1]))
  const signOpacity = { budget: 1, plan: 1 }
  /** 실제 내용이 놓이면 함께 지우는 것 */
  const covered = new Map<THREE.Object3D, 'budget' | 'plan'>()
  for (const view of ['budget', 'plan'] as const) covered.set(signs[view], view).set(marquees[view].mesh, view)
  const local = new THREE.Vector3()
  const fade = (side: Side, share: number) => {
    sides[side].visible = share > 0.01
    sides[side].traverse((part) => {
      if (!(part instanceof THREE.Mesh || part instanceof THREE.Points)) return
      const material = part.material as THREE.Material
      const view = covered.get(part)
      const own = view ? signOpacity[view] : part instanceof THREE.Points ? 0.9 : 1
      material.opacity = own * share
      const clear = own < 1 || share < 1 || view !== undefined
      if (material.transparent !== clear) {
        material.transparent = clear
        material.needsUpdate = true
      }
    })
  }

  return {
    group,
    pictures: [night, floor, shell, boards, things, rug],
    /** 광선이 닿은 보드. 다른 것에 가린 보드도 고르므로 트리 장식을 먼저 살핀다. */
    boardAt: (ray: THREE.Raycaster) => ray.intersectObjects(doors)[0]?.object.userData.view as 'budget' | 'plan' | undefined,
    showCity: map.show,
    /** 카메라와 트리 사이를 막는 벽을 감춘다. 움직이는 중이면 true */
    clearView(eye: THREE.Vector3, step: number) {
      group.worldToLocal(local.copy(eye))
      let changing = false
      for (const name of SIDE_NAMES) {
        const goal = isClear(name, local) ? 1 : 0
        const now = shown.get(name)!
        if (now === goal) continue
        const next = goal ? Math.min(1, now + step) : Math.max(0, now - step)
        shown.set(name, next)
        fade(name, next)
        changing = true
      }
      return changing
    },
    /** 보드에 미리 그려 둔 제목과 그림의 진하기. 실제 내용이 놓이면 지운다. */
    showSign(view: 'budget' | 'plan', opacity: number) {
      if (signOpacity[view] === opacity) return
      signOpacity[view] = opacity
      const side = view === 'budget' ? 'back' : 'left'
      signs[view].visible = marquees[view].mesh.visible = opacity > 0
      fade(side, shown.get(side)!)
    },
    /** 마우스를 올린 보드를 더 밝히고 글씨를 조금 키운다. */
    lightBoard(view: 'budget' | 'plan', near: number) {
      marquees[view].light(near)
      signs[view].scale.setScalar(1 + near * 0.03)
    },
    /** 창밖의 눈과 난롯불, 보드 테두리의 전구를 움직인다. */
    move(seconds: number, delta: number) {
      for (const fall of falls) fall(delta)
      for (const marquee of Object.values(marquees)) marquee.run(seconds)
      flames.forEach((one, i) => {
        const beat = Math.sin(seconds * (6.1 + i * 1.3) + i * 2) + 0.6 * Math.sin(seconds * (10.7 + i) + i)
        one.scale.set(1 - beat * 0.03, 1 + beat * 0.09, 1)
        one.rotation.z = Math.sin(seconds * (3.1 + i * 0.7) + i) * 0.05
      })
    },
  }
}
