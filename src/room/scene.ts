import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { PHOTOS, thumbSrc } from '../photo/photos'
import type { CityShape } from './map'
import { pause } from './pause'
import { ornamentMaterials, PATTERNS } from './ornament'
import { createRandom } from './random'
import { BOARD_HEIGHT, BOARDS, loadRoom, type View } from './room'
import { type FestivalGroup, groupKey } from './search'
import { seasonOf } from './season'
import { loadToys } from './toys'
import { blow, branchRadius, firTree, TREE_BASE, TREE_HEIGHT, wind } from './tree'

export type RoomState = {
  view: View
  city: string
  picked: string | null
  hovered: string | null
  /** 검색과 시 조건에 맞는 장식 */
  shown: ReadonlySet<string>
}

type Options = {
  /** 방이 들어갈 자리. 캔버스와 이름표를 이 안에 만든다. */
  root: HTMLElement
  state: RoomState
  cities: CityShape[]
  groups: FestivalGroup[]
  onPick: (key: string) => void
  onClear: () => void
  /** 방 안의 보드를 눌렀을 때 */
  onVisit: (view: 'budget' | 'plan') => void
  /** 카메라가 보던 곳을 옮겨 새 자리에 거의 닿았을 때 */
  onArrive: (view: View) => void
}

type Hanging = {
  key: string
  label: string
  city: string
  group: THREE.Group
  home: THREE.Vector3
  /** 매단 곳에서 장식 가운데까지 내려온 길이 */
  drop: number
  angle: number
  swing: number
  size: number
  scale: number
}

/** 마우스를 올린 보드에 붙이는 말 */
const BOARD_TAGS = { budget: '눌러서 예산 검토 보기', plan: '눌러서 축제 기획 보기' }
const BULBS = 210
const FILLERS = 116
/** 트리와 보드 사이를 오가는 데 걸리는 시간 (초) */
const FLIGHT = 2
/** 카메라가 위아래로 돌 수 있는 범위 (rad). 옆으로는 트리 둘레를 끝없이 돈다. */
const PITCH = { min: 0.02, max: 0.5 }
const ZOOM = { min: 0.5, max: 1 }

/** 목표값으로 부드럽게 다가간다. 거의 닿았으면 목표값을 그대로 준다. */
const approach = (value: number, goal: number, rate: number) =>
  Math.abs(goal - value) < 0.001 ? goal : value + (goal - value) * rate

/** 축제 장식을 건 큰 트리와 방을 그린다. WebGL을 쓸 수 없으면 오류를 던진다. */
export async function createRoomScene({ root, state: first, cities, groups, onPick, onClear, onVisit, onArrive }: Options) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const random = createRandom()
  const [room, toys] = await Promise.all([
    loadRoom(cities, new Set(groups.map((group) => group.city)), random),
    loadToys(),
  ])
  const canvas = document.createElement('canvas')
  // 같은 일을 하는 목록이 옆에 있어서, 화면 낭독기에는 그림으로만 알린다.
  canvas.setAttribute('role', 'img')
  canvas.setAttribute('aria-label', '축제 사진과 장식을 건 크리스마스트리가 있는 방')
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  const tag = document.createElement('div')
  tag.className = 'room-tag'
  tag.setAttribute('aria-hidden', 'true')
  root.prepend(canvas, tag)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#5a2f17')
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 90)
  const tree = new THREE.Group()
  const hangings: Hanging[] = []
  const byKey = new Map<string, Hanging>()

  let state = first
  let pointed: string | null = null
  let pointedBoard: 'budget' | 'plan' | undefined
  /** 캔버스 안의 마우스 자리 */
  const mouse = { x: 0, y: 0 }
  let dirty = true

  room.group.updateMatrixWorld(true)
  await buildLights()
  await pause()
  const { bulbs, bulbHomes } = buildTree()
  await pause()
  hangFestivals()
  await pause()
  scene.add(tree, room.group, toys.train)

  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  const composer = new EffectComposer(
    renderer,
    new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }),
  )
  composer.addPass(new RenderPass(scene, camera))
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.34, 0.65, 1.25))
  composer.addPass(new OutputPass())

  // ---- 만들기 ----

  async function buildLights() {
    // 장식의 유리와 금속에 방이 비치도록, 트리 자리에서 둘러본 방을 환경으로 쓴다
    const generator = new THREE.PMREMGenerator(renderer)
    const around = new THREE.Scene()
    around.add(room.group)
    // 큰 그림은 하나씩 그래픽 카드에 올리고, 셰이더는 기다리는 동안 만들게 한다. 한꺼번에 하면 화면이 1초 넘게 멈춘다.
    for (const picture of room.pictures) {
      renderer.initTexture(picture)
      await pause()
    }
    const sample = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType })
    renderer.setRenderTarget(sample)
    await renderer.compileAsync(around, camera)
    renderer.setRenderTarget(null)
    sample.dispose()
    scene.environment = generator.fromScene(around, 0.01, 0.1, 60, { position: new THREE.Vector3(0, 3.4, 0) }).texture
    scene.environmentIntensity = 1
    generator.dispose()
    const key = new THREE.DirectionalLight('#ffdcae', 2.6)
    key.position.set(-6, 11, 11)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.radius = 4
    key.shadow.bias = -0.0005
    key.shadow.normalBias = 0.03
    Object.assign(key.shadow.camera, { left: -5.5, right: 5.5, top: 5.5, bottom: -5.5, near: 4, far: 28 })
    key.target.position.set(0, 3, 0)
    const hearth = new THREE.PointLight('#ff8a3c', 16, 16, 1.7)
    hearth.position.set(5.5, 1.6, -2)
    // 뒤로 돌아갔을 때도 사진이 어둡지 않게 반대쪽에서 약하게 비춘다
    const behind = new THREE.DirectionalLight('#ffd3a0', 1.5)
    behind.position.set(5, 8, -11)
    const moon = new THREE.DirectionalLight('#8fb0ff', 0.5)
    moon.position.set(-9, 5, -4)
    scene.add(key, key.target, behind, hearth, moon)
  }

  function buildTree() {
    const { star, trunk } = toys
    star.position.y = TREE_BASE + TREE_HEIGHT + 0.3
    const bulbMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.048, 8, 6),
      new THREE.MeshBasicMaterial({ toneMapped: false }),
      BULBS,
    )
    const homes = Array.from({ length: BULBS }, (_, i) => {
      // 아래쪽 둘레가 길므로 아래에 더 많이 건다
      const t = 0.96 * (1 - Math.sqrt(1 - (i + 0.5) / BULBS))
      const angle = t * 9 * Math.PI * 2
      const r = branchRadius(t) + 0.04
      return new THREE.Vector3(Math.cos(angle) * r, TREE_BASE + TREE_HEIGHT * t - 0.16 * r, Math.sin(angle) * r)
    })
    tree.add(...firTree(random), trunk, star, bulbMesh)
    return { bulbs: bulbMesh, bulbHomes: homes }
  }

  /** 사진이 있는 축제는 사진을, 없는 축제는 열린 계절 색의 공을 건다. */
  function hangFestivals() {
    const ball = new THREE.SphereGeometry(1, 32, 24)
    const cap = new THREE.CylinderGeometry(0.2, 0.24, 0.2, 14)
    const gold = new THREE.MeshStandardMaterial({ color: '#d9a441', metalness: 1, roughness: 0.28 })
    const paper = new THREE.MeshStandardMaterial({ color: '#fffdf8', roughness: 0.7 })
    const materialOf = ornamentMaterials()
    const loader = new THREE.TextureLoader()

    // 이미 건 장식과 가장 멀리 떨어지는 높이를 찾는다
    const taken: THREE.Vector3[] = []
    const onTree = (t: number, angle: number) =>
      new THREE.Vector3(Math.cos(angle) * branchRadius(t), TREE_HEIGHT * t, Math.sin(angle) * branchRadius(t))
    const roomiest = (angle: number, low: number, high: number) => {
      let best = low
      let widest = -1
      for (let t = low; t <= high; t += 0.03) {
        const at = onTree(t, angle)
        const gap = Math.min(3, ...taken.map((other) => other.distanceTo(at)))
        if (gap <= widest) continue
        widest = gap
        best = t
      }
      taken.push(onTree(best, angle))
      return best
    }

    // 같은 시의 축제를 이웃한 줄기에 모아, 시를 고르면 카메라가 그쪽으로 간다
    const sorted = groups.toSorted((a, b) => a.city.localeCompare(b.city, 'ko') || a.name.localeCompare(b.name, 'ko'))
    sorted.forEach((group, i) => {
      const photo = PHOTOS[group.name]
      const share = (i + 0.5) / sorted.length
      const angle = share * Math.PI * 2
      const t = roomiest(angle, 0.22, 0.68)
      const hanger = new THREE.Group()
      const size = photo ? 0.42 : 0.27
      const drop = photo ? size * 1.05 : size * 1.3
      if (photo) {
        const back = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.03), paper)
        const front = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#b9aea0' }))
        const fit = (aspect: number) => {
          const w = size * 1.75 * Math.min(1, Math.sqrt(aspect / 1.2))
          const h = w / aspect
          back.scale.set(w + 0.09, h + 0.18, 1)
          back.position.y = -drop
          front.scale.set(w, h, 1)
          front.position.set(0, -drop + 0.045, 0.019)
        }
        fit(1.4)
        back.castShadow = true
        hanger.add(back, front)
        loader.load(thumbSrc(photo)!, (texture) => {
          texture.colorSpace = THREE.SRGBColorSpace
          texture.anisotropy = 8
          const { width, height } = texture.image as HTMLImageElement
          fit(width / height)
          // 그늘에서도 사진이 보이게 스스로 조금 밝힌다
          front.material = new THREE.MeshStandardMaterial({
            map: texture,
            emissiveMap: texture,
            emissive: '#fff',
            emissiveIntensity: 0.32,
            roughness: 0.65,
          }) as never
          dirty = true
        })
      } else {
        const bauble = new THREE.Mesh(ball, materialOf(seasonOf(group.latest.start), i % PATTERNS))
        bauble.scale.setScalar(size)
        bauble.position.y = -drop
        bauble.rotation.y = random(0, 6)
        bauble.castShadow = true
        const top = new THREE.Mesh(cap, gold)
        top.scale.setScalar(size)
        top.position.y = -size * 0.26
        hanger.add(bauble, top)
      }
      const r = branchRadius(t) + (photo ? 0.3 : size * 0.4)
      hanger.position.set(Math.cos(angle) * r, TREE_BASE + TREE_HEIGHT * t - 0.15 * r + drop, Math.sin(angle) * r)
      const hanging: Hanging = {
        key: groupKey(group),
        label: group.name,
        city: group.city,
        group: hanger,
        home: hanger.position.clone(),
        drop,
        angle,
        swing: random(0, 6),
        size,
        scale: 1,
      }
      tree.add(hanger)
      hangings.push(hanging)
      byKey.set(hanging.key, hanging)
    })

    // 사이사이의 빈 곳은 누르지 않는 장난감과 작은 공으로 채운다
    const colors = ['autumn', 'spring', 'winter', 'summer'] as const
    const glass = new THREE.MeshPhysicalMaterial({ color: '#b01226', metalness: 0.55, roughness: 0.18, clearcoat: 1 })
    const turns: THREE.Matrix4[][] = toys.toys.map(() => [])
    const placer = new THREE.Object3D()
    for (let i = 0; i < FILLERS; i++) {
      const angle = i * 2.39996
      const t = roomiest(angle, 0.02, 0.9)
      const r = branchRadius(t) + 0.02
      const small = 1 - t * 0.35
      placer.position.set(Math.cos(angle) * r, TREE_BASE + TREE_HEIGHT * t - 0.05 * r, Math.sin(angle) * r)
      if (i % 5 < 2) {
        placer.rotation.set(random(-0.12, 0.02), Math.PI / 2 - angle + random(-0.3, 0.3), random(-0.16, 0.16), 'YXZ')
        placer.position.y += 0.3
        placer.scale.setScalar(1.12 * small)
        placer.updateMatrix()
        turns[(i * 3) % turns.length]!.push(placer.matrix.clone())
        continue
      }
      const season = colors[i % 4]!
      const bauble = new THREE.Mesh(ball, i % 3 ? materialOf(season, i % PATTERNS) : glass)
      const top = new THREE.Mesh(cap, gold)
      bauble.scale.setScalar(random(0.13, 0.21) * small)
      bauble.position.copy(placer.position)
      bauble.castShadow = true
      top.position.y = 1.04
      bauble.add(top)
      tree.add(bauble)
    }
    toys.toys.forEach((toy, kind) => {
      toy.updateMatrix()
      const many = new THREE.InstancedMesh(toy.geometry, toy.material, turns[kind]!.length)
      turns[kind]!.forEach((turn, i) => many.setMatrixAt(i, turn.multiply(toy.matrix)))
      many.castShadow = many.receiveShadow = true
      tree.add(many)
    })
  }

  // ---- 움직임 ----

  const glow = new THREE.Color()
  const placer = new THREE.Object3D()
  function lightBulbs(time: number) {
    bulbHomes.forEach((home, i) => {
      const wave = Math.sin(time * (0.9 + (i % 7) * 0.13) + i * 2.4)
      const light = calm ? 1 : 0.3 + 1.1 * wave ** 4 + 0.2 * Math.max(0, wave)
      blow(home, placer.position)
      placer.updateMatrix()
      bulbs.setMatrixAt(i, placer.matrix)
      bulbs.setColorAt(i, glow.setRGB(6 * light, 3.5 * light, 1.35 * light))
    })
    bulbs.instanceMatrix.needsUpdate = true
    if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true
  }

  function swingOrnaments(seconds: number) {
    for (const { home, group, swing, angle } of hangings) {
      if (!calm) blow(home, group.position)
      const sway = calm ? 0 : 1
      // 바깥을 보게 돌리고, 트리의 기울기만큼 살짝 눕힌다
      group.rotation.set(
        -0.12 + Math.sin((seconds + swing) * 1.5) * 0.05 * sway,
        Math.PI / 2 - angle,
        Math.sin((seconds + swing) * 1.27 + 1) * 0.07 * sway + Math.sin(swing * 9) * 0.07,
        'YXZ',
      )
    }
  }

  // ---- 카메라와 크기 ----

  /** 그 각도에 걸린 장식을 마주 보는 카메라의 방향. 지금 자리에서 가까운 쪽으로 돈다. */
  const facing = (angle: number) => {
    const yaw = Math.PI / 2 - angle
    return yaw + Math.round((eye.yaw - yaw) / (Math.PI * 2)) * Math.PI * 2
  }
  const eye = { height: 3.6, distance: 20, shift: 0, yaw: 0, pitch: 0.13, zoom: 1 }
  const part = <T extends HTMLElement>(selector: string) => root.parentElement?.querySelector<T>(selector) ?? null
  // 보드에서 돌아올 때 목록은 화면 밖에서 밀려 들어온다. 움직이는 중에도 자리 잡을 곳을 잰다.
  const panelEdge = () => {
    const panel = part('.finder-panel')
    return panel ? panel.offsetLeft + panel.offsetWidth : 0
  }
  const goal = { ...eye }
  let wide = true
  let quality = 1

  function aim() {
    const picked = state.picked ? byKey.get(state.picked) : undefined
    const width = canvas.clientWidth
    const letter = part('.letter')
    const from = wide ? panelEdge() : 0
    const to = wide && picked && letter ? letter.offsetLeft : width
    const free = Math.max(0.2, (to - from) / width)
    goal.shift = (from + to) / 2 - width / 2
    // 트리의 폭과 높이가 남은 자리에 들어오는 거리
    const half = Math.tan((camera.fov * Math.PI) / 360) * 2
    if (picked) {
      goal.distance = Math.max(wide ? 12 : 10, 4.4 / (half * camera.aspect * free))
      goal.height = Math.max(1.8, picked.home.y - picked.drop)
    } else {
      goal.distance = Math.max((wide ? 9.1 : 8.8) / half, (wide ? 9 : 7) / (half * camera.aspect * free))
      goal.height = 3.3
    }
    Object.assign(goal, { pitch: 0.13, zoom: 1 })
    const mine = hangings.filter((item) => item.city === state.city)
    if (picked) goal.yaw = facing(picked.angle)
    else if (mine.length) goal.yaw = facing(mine.reduce((sum, item) => sum + item.angle, 0) / mine.length)
    room.showCity(picked?.city ?? state.city)
    if (calm) Object.assign(eye, goal)
    dirty = true
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return
    wide = matchMedia('(min-width: 821px)').matches
    const ratio = Math.min(devicePixelRatio, width * height > 1.6e6 ? 1.25 : 1.75) * quality
    renderer.setPixelRatio(ratio)
    renderer.setSize(width, height, false)
    composer.setPixelRatio(ratio)
    composer.setSize(width, height)
    camera.aspect = width / height
    aim()
  }

  // ---- 그리기 ----

  const point = new THREE.Vector3()
  const centerOf = (item: Hanging) => item.group.localToWorld(point.set(0, -item.drop, 0))
  /** 1이면 정면, 0보다 작으면 트리 뒤쪽 */
  const frontness = (item: Hanging) => Math.sin(item.angle + eye.yaw)

  function placeTag() {
    const named = byKey.get(pointed ?? state.hovered ?? '')
    const still = state.view === 'tree' && !flight
    const visible = still && named && named.key !== state.picked && frontness(named) > 0
    if (still && pointedBoard) {
      tag.textContent = BOARD_TAGS[pointedBoard]
      const half = tag.offsetWidth / 2
      const x = Math.min(canvas.clientWidth - 8 - half, Math.max((wide ? panelEdge() + 12 : 8) + half, mouse.x))
      const y = Math.min(canvas.clientHeight - tag.offsetHeight - 8, mouse.y + 26)
      tag.style.transform = `translate(${x}px, ${canvas.offsetTop + y}px) translateX(-50%)`
    } else if (visible) {
      centerOf(named).project(camera)
      const from = wide ? panelEdge() + 12 : 8
      const letter = wide && state.picked ? part('.letter') : null
      const to = letter ? letter.offsetLeft - 12 : canvas.clientWidth - 8
      tag.textContent = named.label
      const half = tag.offsetWidth / 2
      const x = Math.min(to - half, Math.max(from + half, ((point.x + 1) / 2) * canvas.clientWidth))
      const y = ((1 - point.y) / 2) * canvas.clientHeight + (named.size * 640) / eye.distance
      tag.style.transform = `translate(${x}px, ${canvas.offsetTop + y}px) translateX(-50%)`
    }
    tag.style.visibility = visible || (still && pointedBoard) ? 'visible' : 'hidden'
  }

  // 트리와 보드 사이는 카메라가 날아간다. 자세는 위치, 보는 곳, 화면에서 옆으로 민 거리다.
  const newPose = () => ({ position: new THREE.Vector3(), target: new THREE.Vector3(), x: 0, y: 0 })
  const here = newPose()
  const start = newPose()
  const end = newPose()
  let flight: { done: number; told: boolean } | null = null

  function poseFor(view: View, pose: typeof here) {
    if (view === 'tree') {
      const distance = eye.distance * eye.zoom
      const flat = Math.cos(eye.pitch) * distance
      pose.position.set(Math.sin(eye.yaw) * flat, eye.height + Math.sin(eye.pitch) * distance, Math.cos(eye.yaw) * flat)
      pose.target.set(0, eye.height, 0)
      pose.x = eye.shift
      pose.y = 0
    } else {
      // 보드의 안쪽이 내용이 놓일 자리와 꼭 맞는 거리에 선다
      const { clientWidth: width, clientHeight: height } = canvas
      const box = part('.board')?.getBoundingClientRect() ?? canvas.getBoundingClientRect()
      const edge = canvas.getBoundingClientRect()
      const { at, turn } = BOARDS[view]
      const distance = (height * BOARD_HEIGHT) / (box.height * 2 * Math.tan((camera.fov * Math.PI) / 360))
      pose.target.copy(at)
      pose.position.set(Math.sin(turn), 0, Math.cos(turn)).multiplyScalar(distance).add(at)
      room.group.localToWorld(pose.target)
      room.group.localToWorld(pose.position)
      pose.x = box.left - edge.left + box.width / 2 - width / 2
      pose.y = box.top - edge.top + box.height / 2 - height / 2
    }
  }

  const signs = { budget: 1, plan: 1 }
  const lights = { budget: 0, plan: 0 }
  function placeCamera(delta: number) {
    poseFor(state.view, end)
    if (flight) {
      flight.done = Math.min(1, flight.done + delta / FLIGHT)
      const t = flight.done
      const eased = t ** 3 * (t * (6 * t - 15) + 10)
      // 트리 둘레를 따라 돌면서 간다. 곧장 가로지르면 트리에 부딪히거나 화면이 홱 돈다.
      const from = Math.atan2(start.position.x, start.position.z)
      const turn = Math.atan2(end.position.x, end.position.z) - from
      const angle = from + (turn - Math.round(turn / (Math.PI * 2)) * Math.PI * 2) * eased
      const near = Math.hypot(start.position.x, start.position.z)
      const flat = near + (Math.hypot(end.position.x, end.position.z) - near) * eased
      here.position.set(
        Math.sin(angle) * flat,
        start.position.y + (end.position.y - start.position.y) * eased,
        Math.cos(angle) * flat,
      )
      here.target.lerpVectors(start.target, end.target, eased)
      here.x = start.x + (end.x - start.x) * eased
      here.y = start.y + (end.y - start.y) * eased
      // 거의 멈춘 뒤에 내용을 놓아야 글과 보드가 따로 놀지 않는다
      if (t > 0.9 && !flight.told) {
        flight.told = true
        onArrive(state.view)
      }
      if (t === 1) flight = null
      dirty = true
    } else {
      here.position.copy(end.position)
      here.target.copy(end.target)
      here.x = end.x
      here.y = end.y
    }
    const { clientWidth: width, clientHeight: height } = canvas
    camera.position.copy(here.position)
    camera.lookAt(here.target)
    camera.setViewOffset(width, height, -here.x, -here.y, width, height)
    if (room.clearView(here.position, calm ? 1 : delta * 3.5)) dirty = true
    for (const view of ['budget', 'plan'] as const) {
      const light = approach(lights[view], pointedBoard === view ? 1 : 0, calm ? 1 : 1 - Math.exp(-delta * 7))
      if (light !== lights[view]) {
        lights[view] = light
        room.lightBoard(view, light)
        dirty = true
      }
      const covered = state.view === view && (!flight || flight.told)
      const next = approach(signs[view], covered ? 0 : 1, calm ? 1 : 1 - Math.exp(-delta * 9))
      if (next === signs[view]) continue
      signs[view] = next
      room.showSign(view, next)
      dirty = true
    }
  }

  let last = 0
  let slowFrames = 0
  let dragging: { x: number; y: number; yaw: number; pitch: number; moved: boolean } | null = null
  function frame(now: number) {
    const gap = now - last
    const delta = Math.min(0.1, gap / 1000)
    const rate = (speed: number) => (calm ? 1 : 1 - Math.exp(-delta * speed))
    last = now
    // 느린 컴퓨터에서는 해상도를 낮춰 움직임을 지킨다
    slowFrames = Math.max(0, slowFrames + (gap > 30 ? 1 : -1))
    if (slowFrames > 60 && quality > 0.55 && !flight) {
      quality *= 0.8
      slowFrames = 0
      resize()
    }

    for (const axis of ['height', 'distance', 'shift', 'yaw', 'pitch', 'zoom'] as const) {
      const next = approach(eye[axis], goal[axis], rate(dragging ? 14 : 3.4))
      if (next !== eye[axis]) dirty = true
      eye[axis] = next
    }
    placeCamera(delta)

    for (const item of hangings) {
      const big = item.key === state.picked || item.key === (pointed ?? state.hovered)
      const next = approach(item.scale, big ? 1.4 : state.shown.has(item.key) ? 1 : 0.4, rate(9))
      if (next === item.scale) continue
      item.scale = next
      item.group.scale.setScalar(next)
      dirty = true
    }
    // 보드 앞에 서 있는 동안에는 움직이는 것이 보이지 않으므로 그리지 않는다
    if (!calm && (state.view === 'tree' || flight)) {
      wind.value = now / 1000
      swingOrnaments(now / 1000)
      lightBulbs(now / 1000)
      room.move(now / 1000, delta)
      toys.drive(now / 1000)
      dirty = true
    }
    if (!dirty) return
    composer.render()
    placeTag()
    dirty = false
  }

  // ---- 누르고 돌리기 ----

  const ray = new THREE.Raycaster()
  const pointer = new THREE.Vector2()
  function hit(event: PointerEvent | MouseEvent) {
    const box = canvas.getBoundingClientRect()
    pointer.set(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2)
    ray.setFromCamera(pointer, camera)
    // 작은 장식도 누르기 쉽게 가장자리에 여유를 둔다. 트리 뒤쪽 장식은 고르지 않는다.
    let nearest: string | null = null
    let nearestDistance = 1
    for (const item of hangings) {
      if (frontness(item) < 0.05 || !state.shown.has(item.key)) continue
      const distance = ray.ray.distanceToPoint(centerOf(item)) / (item.size * 1.05 + 0.06)
      if (distance < nearestDistance) {
        nearestDistance = distance
        nearest = item.key
      }
    }
    return nearest
  }
  function setPointed(next: string | null, board?: typeof pointedBoard) {
    if (next === pointed && board === pointedBoard && !board) return
    pointed = next
    pointedBoard = board
    canvas.style.cursor = next || board ? 'pointer' : ''
    dirty = true
  }

  // 두 손가락으로 벌리거나 휠을 굴리면 가까이 본다
  const fingers = new Map<number, PointerEvent>()
  let pinch: { gap: number; zoom: number } | null = null
  const spread = () => {
    const [a, b] = [...fingers.values()]
    return a && b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 1
  }
  const zoomTo = (zoom: number) => {
    goal.zoom = THREE.MathUtils.clamp(zoom, ZOOM.min, ZOOM.max)
    dirty = true
  }
  canvas.addEventListener(
    'wheel',
    (event) => {
      if (state.view !== 'tree') return
      event.preventDefault()
      zoomTo(goal.zoom * Math.exp(event.deltaY * 0.0011))
    },
    { passive: false },
  )
  canvas.addEventListener('pointerdown', (event) => {
    if (state.view !== 'tree') return
    fingers.set(event.pointerId, event)
    if (fingers.size === 2) {
      pinch = { gap: spread(), zoom: goal.zoom }
      dragging = null
      return
    }
    dragging = { x: event.clientX, y: event.clientY, yaw: goal.yaw, pitch: goal.pitch, moved: false }
    canvas.setPointerCapture(event.pointerId)
  })
  canvas.addEventListener('pointermove', (event) => {
    if (fingers.has(event.pointerId)) fingers.set(event.pointerId, event)
    if (pinch) {
      zoomTo((pinch.zoom * pinch.gap) / spread())
      return
    }
    if (!dragging) {
      if (state.view !== 'tree') return
      const key = event.pointerType === 'mouse' ? hit(event) : null
      const box = canvas.getBoundingClientRect()
      Object.assign(mouse, { x: event.clientX - box.left, y: event.clientY - box.top })
      setPointed(key, event.pointerType === 'mouse' && !key ? room.boardAt(ray) : undefined)
      return
    }
    const far = event.clientX - dragging.x
    const high = event.clientY - dragging.y
    if (Math.hypot(far, high) > 6) dragging.moved = true
    if (!dragging.moved) return
    setPointed(null)
    canvas.style.cursor = 'grabbing'
    // 트리는 서 있고 카메라가 트리를 가운데 두고 돈다
    goal.yaw = dragging.yaw - far * 0.006
    goal.pitch = THREE.MathUtils.clamp(dragging.pitch + high * 0.0028, PITCH.min, PITCH.max)
    root.dataset.turned = ''
    dirty = true
  })
  const release = (event: PointerEvent) => {
    fingers.delete(event.pointerId)
    if (fingers.size === 0) pinch = null
    dragging = null
    canvas.style.cursor = pointed ? 'pointer' : ''
  }
  canvas.addEventListener('pointerup', (event) => {
    const turned = dragging?.moved || pinch !== null
    release(event)
    if (turned || state.view !== 'tree') return
    const key = hit(event)
    const board = room.boardAt(ray)
    if (key) onPick(key)
    else if (board) onVisit(board)
    else if (state.picked) onClear()
  })
  canvas.addEventListener('pointercancel', release)
  canvas.addEventListener('pointerleave', () => setPointed(null))

  // ---- 시작과 정리 ----

  lightBulbs(0)
  swingOrnaments(0)
  resize()
  Object.assign(eye, goal)
  // 카메라 앞을 막는 벽을 처음부터 감춰 둔다. 그러지 않으면 방이 나타날 때 벽이 잠깐 비친다.
  placeCamera(1)
  // 셰이더를 미리 만들어 첫 장면에서 화면이 멈추지 않게 한다. 실제로 그릴 곳을 정해 둬야 같은 셰이더가 나온다.
  renderer.setRenderTarget(composer.readBuffer)
  await renderer.compileAsync(scene, camera)
  renderer.setRenderTarget(null)
  await pause()
  const sizeObserver = new ResizeObserver(() => resize())
  sizeObserver.observe(canvas)
  // 화면 밖으로 나가면 그리지 않는다
  const viewObserver = new IntersectionObserver(([entry]) => {
    last = performance.now()
    renderer.setAnimationLoop(entry?.isIntersecting ? frame : null)
  })
  viewObserver.observe(canvas)

  return {
    update(next: RoomState) {
      const moved = next.city !== state.city || next.picked !== state.picked || next.view !== state.view
      if (next.view !== state.view) {
        Object.assign(start, { x: here.x, y: here.y })
        start.position.copy(here.position)
        start.target.copy(here.target)
        flight = { done: calm ? 1 : 0, told: false }
      }
      state = next
      if (moved) {
        pointed = null
        pointedBoard = undefined
        aim()
      }
      dirty = true
    },
    dispose() {
      renderer.setAnimationLoop(null)
      sizeObserver.disconnect()
      viewObserver.disconnect()
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh || object instanceof THREE.Points)) return
        object.geometry.dispose()
        for (const material of [object.material].flat() as THREE.Material[]) {
          if ('map' in material) (material.map as THREE.Texture | null)?.dispose()
          material.dispose()
        }
      })
      scene.environment?.dispose()
      composer.dispose()
      renderer.dispose()
      canvas.remove()
      tag.remove()
    },
  }
}
