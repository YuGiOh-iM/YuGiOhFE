import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import type { FestivalItem } from '../api/client'
import { lightTexture, ornamentMaterials, ornamentSize, PATTERNS } from './ornament'
import { createRandom } from './random'
import { seasonOf } from './season'
import {
  blow,
  branchRadius,
  needleMaterial,
  starGeometry,
  TREE_BASE,
  TREE_HEIGHT,
  TREE_RADIUS,
  treeShape,
  wind,
} from './tree'

/** 시 경계. 통계청 행정구역 경계(2018)를 단순화했고 1칸은 12km다. */
export type CityShape = { name: string; at: number[]; polys: number[][][] }

export type MapState = {
  city: string
  picked: string | null
  hovered: string | null
  /** 검색과 시 조건에 맞는 축제 */
  shown: ReadonlySet<string>
}

type Options = {
  /** 지도가 들어갈 자리. 캔버스와 이름표를 이 안에 만든다. */
  root: HTMLElement
  /** 지도를 가리는 왼쪽 패널. 이름표가 그 위에 겹치지 않게 한다. */
  panel: HTMLElement
  cities: CityShape[]
  festivals: FestivalItem[]
  onCity: (city: string) => void
  onFestival: (eventId: string) => void
}

type Ornament = {
  festival: FestivalItem
  town: Town
  group: THREE.Group
  ball: THREE.Mesh
  home: THREE.Vector3
  swing: number
  size: number
  scale: number
}
type Town = {
  name: string
  group: THREE.Group
  tree: THREE.Group
  bulbs: THREE.InstancedMesh
  bulbHomes: THREE.Vector3[]
  label: HTMLButtonElement
  at: THREE.Vector3
  lift: number
  size: number
}

/** 톤 매핑을 거친 화면 색이 index.css의 --red와 맞아야 한다. 가운데는 지도 뒤로 번지는 빛이다. */
const SKY = { edge: '#8e1524', glow: '#a92a38' }
const BULBS = 46
const TREE_SIZE = { overview: 0.14, active: 0.25, rest: 0.085 }
/** 서남부 시들은 붙어 있어서 이름표를 옆으로 뺀다: 왼쪽 -1 / 오른쪽 1, 위로 올릴 px */
const LABEL_SIDE: Record<string, [side: number, up: number]> = {
  부천: [-1, 6],
  시흥: [-1, 9],
  안산: [-1, -3],
  광명: [1, 20],
  안양: [1, 6],
  수원: [1, 0],
}

/** 목표값으로 부드럽게 다가간다. 거의 닿았으면 목표값을 그대로 준다. */
const approach = (value: number, goal: number, rate: number) =>
  Math.abs(goal - value) < 0.001 ? goal : value + (goal - value) * rate

/** 눈 덮인 경기도 지도를 그린다. WebGL을 쓸 수 없으면 오류를 던진다. */
export function createMapScene({ root, panel, cities, festivals, onCity, onFestival }: Options) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const random = createRandom()
  const canvas = document.createElement('canvas')
  // 같은 일을 하는 시 버튼과 목록이 옆에 있어서, 화면 낭독기에는 그림으로만 알린다.
  canvas.setAttribute('role', 'img')
  canvas.setAttribute('aria-label', '축제를 연 시마다 크리스마스트리를 세운 경기도 지도')
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  const labels = document.createElement('div')
  labels.className = 'map-labels'
  const tag = document.createElement('div')
  tag.className = 'map-tag'
  tag.setAttribute('aria-hidden', 'true')
  root.prepend(canvas, labels, tag)

  const scene = new THREE.Scene()
  scene.background = redSky()
  const camera = new THREE.PerspectiveCamera(27, 1, 0.1, 80)
  const towns = new Map<string, Town>()
  const plates: THREE.Mesh[] = []
  const ornaments: Ornament[] = []
  const byId = new Map<string, Ornament>()

  let state: MapState = { city: '', picked: null, hovered: null, shown: new Set(festivals.map((f) => f.event_id)) }
  let pointed: { city?: string; festival?: string } = {}
  let dirty = true

  buildLights()
  buildTowns()
  const snow = buildSnow()
  const sparkles = buildSparkles()

  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false // 지도가 움직일 때만 다시 그린다
  const composer = new EffectComposer(
    renderer,
    new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }),
  )
  composer.addPass(new RenderPass(scene, camera))
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.7, 1.35))
  composer.addPass(new OutputPass())

  // ---- 만들기 ----

  function redSky() {
    const sky = document.createElement('canvas')
    sky.width = sky.height = 512
    const pen = sky.getContext('2d')!
    pen.fillStyle = SKY.edge
    pen.fillRect(0, 0, 512, 512)
    const wide = matchMedia('(min-width: 821px)').matches
    const light = pen.createRadialGradient(wide ? 350 : 256, 250, 0, wide ? 350 : 256, 250, wide ? 230 : 256)
    light.addColorStop(0, SKY.glow)
    light.addColorStop(1, SKY.edge)
    pen.fillStyle = light
    pen.fillRect(0, 0, 512, 512)
    const texture = new THREE.CanvasTexture(sky)
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
  }

  function buildLights() {
    const generator = new THREE.PMREMGenerator(renderer)
    scene.environment = generator.fromScene(new RoomEnvironment(), 0.02).texture
    scene.environmentIntensity = 0.32
    generator.dispose()
    const key = new THREE.DirectionalLight('#fff4e6', 2.2)
    key.position.set(-6, 10, 5)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.radius = 4
    key.shadow.bias = -0.0005
    key.shadow.normalBias = 0.02
    Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 26 })
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      new THREE.ShadowMaterial({ color: '#2b0208', opacity: 0.5 }),
    )
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    scene.add(key, new THREE.HemisphereLight('#ffeede', '#7a1420', 0.65), floor)
  }

  function buildTowns() {
    const matte = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.88, envMapIntensity: 0.5 })
    const snowy = [matte('#f8f3ee'), matte('#d9c6bc')]
    const quiet = [matte('#7c1c29'), matte('#5a101b')]
    const { geometry, twigs } = treeShape(random)
    const needles = needleMaterial()
    const core = new THREE.Mesh(
      new THREE.ConeGeometry(TREE_RADIUS * 0.62, TREE_HEIGHT * 0.9, 24),
      new THREE.MeshStandardMaterial({ color: '#04190f', roughness: 1, envMapIntensity: 0 }),
    )
    core.position.y = TREE_BASE + TREE_HEIGHT * 0.43
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 1, 14), matte('#4a2a18'))
    trunk.position.y = 0.4
    const star = new THREE.Mesh(
      starGeometry(),
      new THREE.MeshStandardMaterial({
        color: '#ffc95c',
        metalness: 1,
        roughness: 0.22,
        emissive: '#ff9d1e',
        emissiveIntensity: 0.8,
        flatShading: true,
      }),
    )
    star.position.y = TREE_BASE + TREE_HEIGHT + 0.45
    const ball = new THREE.SphereGeometry(1, 32, 24)
    const cap = new THREE.CylinderGeometry(0.2, 0.24, 0.2, 14)
    const gold = new THREE.MeshStandardMaterial({ color: '#d9a441', metalness: 1, roughness: 0.28 })
    const bulb = new THREE.SphereGeometry(0.075, 8, 6)
    const bulbMaterial = new THREE.MeshBasicMaterial({ toneMapped: false })
    const materialOf = ornamentMaterials()
    const pool = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
    // 눈 위로 번지는 전구 불빛
    const poolMaterial = new THREE.MeshBasicMaterial({
      map: lightTexture(false),
      color: new THREE.Color(1.9, 1.02, 0.4),
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    })
    const names = [...new Set(festivals.map((f) => f.name))]

    for (const city of cities) {
      const mine = festivals.filter((f) => f.city === city.name).sort((a, b) => a.start.localeCompare(b.start))
      const depth = mine.length ? 0.3 : 0.12
      const group = new THREE.Group()
      scene.add(group)
      for (const poly of city.polys) {
        const outline = new THREE.Shape(poly.map(([x = 0, y = 0]) => new THREE.Vector2(x, y)))
        const plate = new THREE.Mesh(
          new THREE.ExtrudeGeometry(outline, {
            depth,
            bevelEnabled: true,
            bevelThickness: 0.035,
            bevelSize: 0.03,
            bevelOffset: -0.045,
            bevelSegments: 3,
          }),
          mine.length ? snowy : quiet,
        )
        plate.rotation.x = -Math.PI / 2
        plate.castShadow = mine.length > 0
        plate.receiveShadow = true
        plate.userData.city = mine.length ? city.name : ''
        plates.push(plate)
        group.add(plate)
      }
      if (!mine.length) continue

      const [x = 0, y = 0] = city.at
      const tree = new THREE.Group()
      tree.scale.setScalar(TREE_SIZE.overview)
      tree.position.set(x, depth + 0.03, -y)
      const branches = new THREE.InstancedMesh(geometry, needles, twigs.length)
      twigs.forEach(({ matrix, tint }, i) => {
        branches.setMatrixAt(i, matrix)
        branches.setColorAt(i, tint)
      })
      branches.castShadow = branches.receiveShadow = true
      branches.rotation.y = random(0, 6)
      const bulbs = new THREE.InstancedMesh(bulb, bulbMaterial, BULBS)
      const bulbHomes = Array.from({ length: BULBS }, (_, i) => {
        const t = ((i + 0.5) / BULBS) * 0.95
        const angle = t * 4.6 * Math.PI * 2
        const r = branchRadius(t) + 0.05
        return new THREE.Vector3(Math.cos(angle) * r, TREE_BASE + TREE_HEIGHT * t - 0.16 * r, Math.sin(angle) * r)
      })
      const light = new THREE.Mesh(pool, poolMaterial)
      light.scale.setScalar(6)
      light.position.y = 0.06
      tree.add(branches, core.clone(), trunk.clone(), star.clone(), bulbs, light)
      group.add(tree)

      const label = document.createElement('button')
      label.type = 'button'
      label.dataset.city = city.name
      label.setAttribute('aria-label', `${city.name}시 축제 ${mine.length}건 보기`)
      const count = document.createElement('small')
      count.textContent = String(mine.length)
      label.append(city.name, count)
      labels.append(label)

      const town: Town = {
        name: city.name,
        group,
        tree,
        bulbs,
        bulbHomes,
        label,
        at: new THREE.Vector3(x, depth, -y),
        lift: 0,
        size: TREE_SIZE.overview,
      }
      towns.set(city.name, town)

      // 장식은 모두 앞쪽에 달아서 트리를 돌리지 않아도 보이게 한다. 위로 갈수록 최근 축제다.
      mine.forEach((festival, i) => {
        const size = ornamentSize(festival.budget_mwon)
        const t = 0.04 + (0.74 * (1 - Math.sqrt(1 - (0.9 * (i + 0.5)) / mine.length))) / (1 - Math.sqrt(0.1))
        const angle = Math.PI / 2 + (((i * 0.618 + 0.3) % 1) - 0.5) * 2.5
        const r = branchRadius(t) + size * 0.35
        const material = materialOf(seasonOf(festival.start), names.indexOf(festival.name) % PATTERNS)
        const ballMesh = new THREE.Mesh(ball, material)
        ballMesh.scale.setScalar(size)
        ballMesh.position.y = -size * 1.3
        ballMesh.rotation.y = random(0, 6)
        ballMesh.castShadow = true
        const capMesh = new THREE.Mesh(cap, gold)
        capMesh.scale.setScalar(size)
        capMesh.position.y = -size * 0.26
        const hanger = new THREE.Group()
        hanger.add(ballMesh, capMesh)
        hanger.position.set(
          Math.cos(angle) * r,
          TREE_BASE + TREE_HEIGHT * t - 0.15 * r + size * 0.8,
          Math.sin(angle) * r,
        )
        tree.add(hanger)
        const ornament: Ornament = {
          festival,
          town,
          group: hanger,
          ball: ballMesh,
          home: hanger.position.clone(),
          swing: random(0, 6),
          size,
          scale: 1,
        }
        ornaments.push(ornament)
        byId.set(festival.event_id, ornament)
      })
    }
  }

  function buildSnow() {
    const flakes = new Float32Array(420 * 3)
    for (let i = 0; i < flakes.length; i += 3) flakes.set([random(-9, 9), random(0, 9), random(-7, 8)], i)
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(flakes, 3))
    const material = new THREE.PointsMaterial({
      size: 0.075,
      map: lightTexture(false),
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    })
    scene.add(new THREE.Points(geometry, material))
    return geometry.getAttribute('position')
  }

  function buildSparkles() {
    const map = lightTexture(true)
    return Array.from({ length: ornaments.length ? 22 : 0 }, () => {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map,
          color: new THREE.Color(3, 2.6, 1.9),
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          opacity: 0,
        }),
      )
      scene.add(sprite)
      return { sprite, start: 0, life: 0, on: undefined as Ornament | undefined }
    })
  }

  // ---- 움직임 ----

  const glow = new THREE.Color()
  const placer = new THREE.Object3D()
  function lightBulbs(time: number) {
    let index = 0
    for (const { bulbs, bulbHomes } of towns.values()) {
      bulbHomes.forEach((home, i) => {
        const seed = index++
        const wave = Math.sin(time * (0.9 + (seed % 7) * 0.13) + seed * 2.4)
        const light = calm ? 1 : 0.3 + 1.1 * wave ** 4 + 0.2 * Math.max(0, wave)
        blow(home, placer.position)
        placer.updateMatrix()
        bulbs.setMatrixAt(i, placer.matrix)
        bulbs.setColorAt(i, glow.setRGB(6 * light, 3.5 * light, 1.35 * light))
      })
      bulbs.instanceMatrix.needsUpdate = true
      if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true
    }
  }

  const spot = new THREE.Vector3()
  function sparkle(time: number) {
    for (const item of sparkles) {
      const progress = (time - item.start) / item.life
      if (!item.on || progress > 1) {
        item.start = time + Math.random() * 2.6
        item.life = 0.7 + Math.random() * 0.8
        item.on = ornaments[Math.floor(Math.random() * ornaments.length)]
        item.sprite.material.opacity = 0
        continue
      }
      const size = item.on.size * item.on.town.size
      const ease = progress < 0 ? 0 : Math.sin(progress * Math.PI)
      item.on.ball.getWorldPosition(spot)
      item.sprite.position.set(spot.x - size * 0.3, spot.y + size * 0.7, spot.z + size * 1.1)
      item.sprite.material.opacity = isShown(item.on) ? ease ** 2 : 0
      item.sprite.material.rotation = progress * 0.35
      item.sprite.scale.setScalar((0.13 + size * 1.5) * (0.5 + 0.5 * ease))
    }
  }

  function moveAir(seconds: number, delta: number) {
    for (let i = 0; i < snow.count; i++) {
      const y = snow.getY(i) - delta * (0.22 + (i % 5) * 0.05)
      snow.setXYZ(i, snow.getX(i) + Math.sin(seconds / 1.4 + i) * delta * 0.06, y < 0 ? 9 : y, snow.getZ(i))
    }
    snow.needsUpdate = true
    wind.value = seconds
    for (const { home, group, swing } of ornaments) {
      blow(home, group.position)
      group.rotation.set(Math.sin((seconds + swing) * 1.5) * 0.07, 0, Math.sin((seconds + swing) * 1.27 + 1) * 0.085)
    }
    lightBulbs(seconds)
    sparkle(seconds)
  }

  // ---- 카메라와 크기 ----

  const eye = { x: 0.2, z: 0.75, distance: 24 }
  const goal = { ...eye }
  let wide = true
  let quality = 1

  const pickedOrnament = () => (state.picked ? byId.get(state.picked) : undefined)
  const activeCity = () => pickedOrnament()?.town.name ?? state.city
  const isShown = (ornament: Ornament) => state.picked !== null || state.shown.has(ornament.festival.event_id)

  function aim() {
    const town = towns.get(activeCity())
    if (town) {
      const near = state.picked ? Math.max(7.4, 4.6 / camera.aspect) : Math.max(9, 6 / camera.aspect)
      Object.assign(goal, { x: town.at.x, z: town.at.z - 0.45, distance: near })
    } else {
      Object.assign(goal, { x: 0.2, z: 0.75, distance: Math.max(wide ? 24 : 20, (wide ? 16 : 23) / camera.aspect) })
    }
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
    // 넓은 화면에서는 왼쪽 패널만큼 지도를 오른쪽으로 민다
    if (wide) camera.setViewOffset(width, height, -width * (width < 1280 ? 0.2 : 0.15), 0, width, height)
    else camera.clearViewOffset()
    camera.updateProjectionMatrix()
    aim()
  }

  // ---- 그리기 ----

  const point = new THREE.Vector3()
  function toScreen() {
    point.project(camera)
    return { x: ((point.x + 1) / 2) * canvas.clientWidth, y: ((1 - point.y) / 2) * canvas.clientHeight }
  }

  function placeLabels() {
    const active = towns.get(activeCity())
    const box = root.getBoundingClientRect()
    const panelEdge = wide ? panel.getBoundingClientRect().right - box.left + 30 : 0
    for (const town of towns.values()) {
      point.copy(town.at)
      point.y += town.lift
      point.z += 0.3
      const { x, y } = toScreen()
      const [side, up] = (!active && LABEL_SIDE[town.name]) || [0, 0]
      const offset = side * (town.label.offsetWidth / 2 + canvas.clientWidth / (wide ? 80 : 36))
      town.label.style.transform = `translate(${x + offset}px, ${canvas.offsetTop + y - up - (side ? 22 : 0)}px) translate(-50%, -4px)`
      town.label.setAttribute('aria-pressed', String(town === active))
      const crowded = active && town !== active && town.at.distanceTo(active.at) < 1.25
      // 축제를 고르면 이름표 하나만 남긴다. 시 이름은 왼쪽 상자에 있다.
      const inside = !state.picked && Math.abs(point.x) < 1 && Math.abs(point.y) < 0.97 && x > panelEdge
      town.label.style.visibility = inside && !crowded ? 'visible' : 'hidden'
    }
    const hovered = byId.get(pointed.festival ?? state.hovered ?? '')
    const named = hovered?.town === active ? hovered : hovered ? undefined : pickedOrnament()
    if (named) {
      named.ball.getWorldPosition(point)
      point.y -= named.size * named.town.size * 1.6
      const { x, y } = toScreen()
      tag.textContent = `${named.festival.name} ${named.festival.year}`
      const half = tag.offsetWidth / 2 + 8
      const top = canvas.offsetTop + y + 6
      // 옆에 걸린 사진과 높이가 겹치면 사진 왼쪽에서 멈춘다
      const photo = root.parentElement?.querySelector('.festival-photo')?.getBoundingClientRect()
      const beside = photo && top < photo.bottom - box.top + 12 && top + tag.offsetHeight > photo.top - box.top - 12
      const right = beside ? photo.left - box.left - 12 : canvas.clientWidth
      const inBox = Math.min(right - half, Math.max(panelEdge + half, x))
      tag.style.transform = `translate(${inBox}px, ${top}px) translateX(-50%)`
    }
    tag.style.visibility = named ? 'visible' : 'hidden'
  }

  let last = 0
  let slowFrames = 0
  let shadowFrames = 3
  function frame(now: number) {
    const gap = now - last
    const delta = Math.min(0.1, gap / 1000)
    const rate = (speed: number) => (calm ? 1 : 1 - Math.exp(-delta * speed))
    last = now
    // 느린 컴퓨터에서는 해상도를 낮춰 움직임을 지킨다
    slowFrames = Math.max(0, slowFrames + (gap > 30 ? 1 : -1))
    if (slowFrames > 60 && quality > 0.55) {
      quality *= 0.8
      slowFrames = 0
      resize()
    }

    for (const axis of ['x', 'z', 'distance'] as const) {
      const next = approach(eye[axis], goal[axis], rate(3.6))
      if (next !== eye[axis]) dirty = true
      eye[axis] = next
    }
    camera.position.set(eye.x, eye.distance * 0.74, eye.z + eye.distance * 0.67)
    camera.lookAt(eye.x, 0.3, eye.z)

    const active = activeCity()
    const lifted = pointed.city ?? byId.get(pointed.festival ?? state.hovered ?? '')?.town.name
    for (const town of towns.values()) {
      const lift = approach(town.lift, town.name === active ? 0.22 : town.name === lifted ? 0.12 : 0, rate(8))
      const goalSize = !active ? TREE_SIZE.overview : town.name === active ? TREE_SIZE.active : TREE_SIZE.rest
      const size = approach(town.size, goalSize, rate(5))
      if (lift === town.lift && size === town.size) continue
      town.lift = town.group.position.y = lift
      town.size = size
      town.tree.scale.setScalar(size)
      shadowFrames = 2
      dirty = true
    }
    for (const ornament of ornaments) {
      const id = ornament.festival.event_id
      const big = id === state.picked || id === (pointed.festival ?? state.hovered)
      const scale = approach(ornament.scale, big ? 1.35 : isShown(ornament) ? 1 : 0.35, rate(9))
      if (scale === ornament.scale) continue
      ornament.scale = scale
      ornament.group.scale.setScalar(scale)
      dirty = true
    }
    if (!calm) {
      moveAir(now / 1000, delta)
      dirty = true
    }
    if (!dirty) {
      // 그림이 멈춰 있어도 사진이 늦게 뜨면 이름표가 비켜야 한다
      if (state.picked) placeLabels()
      return
    }
    if (shadowFrames > 0) {
      shadowFrames--
      renderer.shadowMap.needsUpdate = true
    }
    composer.render()
    placeLabels()
    dirty = false
  }

  // ---- 누르기 ----

  const ray = new THREE.Raycaster()
  const pointer = new THREE.Vector2()
  function hit(event: PointerEvent | MouseEvent): typeof pointed {
    const box = canvas.getBoundingClientRect()
    pointer.set(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2)
    ray.setFromCamera(pointer, camera)
    // 장식은 다가간 상태에서만 고른다. 작은 장식도 누르기 쉽게 가장자리에 여유를 둔다.
    const active = activeCity()
    let nearest: Ornament | undefined
    let nearestDistance = 1
    for (const ornament of ornaments) {
      if (ornament.town.name !== active) continue
      const reach = ornament.size * ornament.town.size + 0.03
      const distance = ray.ray.distanceToPoint(ornament.ball.getWorldPosition(point)) / reach
      if (distance < nearestDistance) {
        nearestDistance = distance
        nearest = ornament
      }
    }
    if (nearest) return { festival: nearest.festival.event_id }
    const city = ray.intersectObjects(plates, false)[0]?.object.userData.city as string | undefined
    return city ? { city } : {}
  }
  function setPointed(next: typeof pointed) {
    if (next.city === pointed.city && next.festival === pointed.festival) return
    pointed = next
    canvas.style.cursor = next.city || next.festival ? 'pointer' : ''
    dirty = true
  }
  const labelCity = (event: Event) => (event.target as HTMLElement).closest('button')?.dataset.city

  canvas.addEventListener('pointermove', (event) => setPointed(hit(event)))
  canvas.addEventListener('pointerleave', () => setPointed({}))
  canvas.addEventListener('click', (event) => {
    const { city, festival } = hit(event)
    if (festival) onFestival(festival)
    else onCity(city ?? '')
  })
  labels.addEventListener('pointerover', (event) => setPointed({ city: labelCity(event) }))
  labels.addEventListener('pointerleave', () => setPointed({}))
  labels.addEventListener('click', (event) => {
    const city = labelCity(event)
    if (city) onCity(city)
  })

  // ---- 시작과 정리 ----

  lightBulbs(0)
  resize()
  Object.assign(eye, goal)
  const sizeObserver = new ResizeObserver(() => {
    resize()
    dirty = true
  })
  sizeObserver.observe(canvas)
  // 화면 밖으로 나가면 그리지 않는다
  const viewObserver = new IntersectionObserver(([entry]) => {
    last = performance.now()
    renderer.setAnimationLoop(entry?.isIntersecting ? frame : null)
  })
  viewObserver.observe(canvas)

  return {
    update(next: MapState) {
      const moved = next.city !== state.city || next.picked !== state.picked
      state = next
      if (moved) {
        pointed = {}
        aim()
      }
      dirty = true
    },
    dispose() {
      renderer.setAnimationLoop(null)
      sizeObserver.disconnect()
      viewObserver.disconnect()
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Sprite)) return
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
      labels.remove()
      tag.remove()
    },
  }
}
