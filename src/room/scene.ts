import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { PHOTOS, thumbSrc } from '../photo/photos'
import { buildRoom, type CityShape } from './furniture'
import { ornamentMaterials, PATTERNS } from './ornament'
import { createRandom } from './random'
import { type FestivalGroup, groupKey } from './search'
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

export type RoomState = {
  city: string
  picked: string | null
  hovered: string | null
  /** 검색과 시 조건에 맞는 장식 */
  shown: ReadonlySet<string>
}

type Options = {
  /** 방이 들어갈 자리. 캔버스와 이름표를 이 안에 만든다. */
  root: HTMLElement
  /** 방을 가리는 왼쪽 판. 트리를 남은 자리의 가운데에 둔다. */
  panel: HTMLElement
  cities: CityShape[]
  groups: FestivalGroup[]
  onPick: (key: string) => void
  onClear: () => void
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

const BULBS = 170
const BERRIES = 54
const FILLERS = 48
/** 가만히 두면 트리가 도는 빠르기 (rad/s) */
const IDLE_SPIN = 0.055

/** 목표값으로 부드럽게 다가간다. 거의 닿았으면 목표값을 그대로 준다. */
const approach = (value: number, goal: number, rate: number) =>
  Math.abs(goal - value) < 0.001 ? goal : value + (goal - value) * rate

/** 축제 장식을 건 큰 트리와 방을 그린다. WebGL을 쓸 수 없으면 오류를 던진다. */
export function createRoomScene({ root, panel, cities, groups, onPick, onClear }: Options) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const random = createRandom()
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
  scene.background = new THREE.Color('#2a1310')
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 90)
  const tree = new THREE.Group()
  const hangings: Hanging[] = []
  const byKey = new Map<string, Hanging>()

  let state: RoomState = { city: '', picked: null, hovered: null, shown: new Set(groups.map(groupKey)) }
  let pointed: string | null = null
  let dirty = true

  buildLights()
  const { bulbs, bulbHomes } = buildTree()
  hangFestivals()
  const room = buildRoom(cities, new Set(groups.map((group) => group.city)), random)
  scene.add(tree, room.group)

  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  const composer = new EffectComposer(
    renderer,
    new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }),
  )
  composer.addPass(new RenderPass(scene, camera))
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.6, 1.3))
  composer.addPass(new OutputPass())

  // ---- 만들기 ----

  function buildLights() {
    const generator = new THREE.PMREMGenerator(renderer)
    scene.environment = generator.fromScene(new RoomEnvironment(), 0.02).texture
    scene.environmentIntensity = 0.34
    generator.dispose()
    const key = new THREE.DirectionalLight('#ffe2bd', 1.75)
    key.position.set(-5, 12, 11)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.radius = 5
    key.shadow.bias = -0.0005
    key.shadow.normalBias = 0.03
    Object.assign(key.shadow.camera, { left: -13, right: 13, top: 13, bottom: -9, near: 1, far: 38 })
    scene.add(key, new THREE.HemisphereLight('#ffe6c8', '#7a3418', 0.6))
  }

  function buildTree() {
    const matte = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.88, envMapIntensity: 0.5 })
    const { geometry, twigs } = treeShape(random)
    const branches = new THREE.InstancedMesh(geometry, needleMaterial(), twigs.length)
    twigs.forEach(({ matrix, tint }, i) => {
      branches.setMatrixAt(i, matrix)
      branches.setColorAt(i, tint)
    })
    branches.castShadow = branches.receiveShadow = true
    const core = new THREE.Mesh(
      new THREE.ConeGeometry(TREE_RADIUS * 0.66, TREE_HEIGHT * 0.92, 24),
      new THREE.MeshStandardMaterial({ color: '#06251a', roughness: 1, envMapIntensity: 0 }),
    )
    core.position.y = TREE_BASE + TREE_HEIGHT * 0.45
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.2, 14), matte('#5a3018'))
    trunk.position.y = 0.6
    const star = new THREE.Mesh(
      starGeometry(),
      new THREE.MeshStandardMaterial({
        color: '#ffd061',
        metalness: 0.6,
        roughness: 0.3,
        emissive: '#ffab2e',
        emissiveIntensity: 1,
        flatShading: true,
      }),
    )
    star.position.y = TREE_BASE + TREE_HEIGHT + 0.42

    const bulbMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.05, 8, 6),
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
    const berries = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.085, 14, 10),
      new THREE.MeshStandardMaterial({ color: '#b3121f', roughness: 0.25, metalness: 0.2 }),
      BERRIES,
    )
    const matrix = new THREE.Matrix4()
    for (let i = 0; i < BERRIES; i++) {
      const t = 0.94 * (1 - Math.sqrt(1 - (i + 0.5) / BERRIES))
      const angle = i * 2.39996 + 1
      const r = branchRadius(t) - 0.02
      berries.setMatrixAt(
        i,
        matrix.makeTranslation(Math.cos(angle) * r, TREE_BASE + TREE_HEIGHT * t - 0.2 * r, Math.sin(angle) * r),
      )
    }
    berries.castShadow = true
    tree.add(branches, core, trunk, star, bulbMesh, berries)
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

    // 같은 시의 축제를 이웃한 줄기에 모아, 시를 고르면 트리가 그쪽으로 돈다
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

    // 사이사이의 빈 곳은 누르지 않는 작은 공으로 채운다
    const colors = ['autumn', 'spring', 'summer', 'winter'] as const
    for (let i = 0; i < FILLERS; i++) {
      const angle = i * 2.39996
      const t = roomiest(angle, 0.03, 0.86)
      const size = random(0.15, 0.2)
      const bauble = new THREE.Mesh(ball, materialOf(colors[i % 4]!, i % PATTERNS))
      const top = new THREE.Mesh(cap, gold)
      const r = branchRadius(t) + 0.03
      bauble.scale.setScalar(size)
      bauble.position.set(Math.cos(angle) * r, TREE_BASE + TREE_HEIGHT * t - 0.15 * r, Math.sin(angle) * r)
      bauble.castShadow = true
      top.position.y = 1.04
      bauble.add(top)
      tree.add(bauble)
    }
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

  /** 장식의 각도가 앞(+z)을 보게 하는 회전. 지금 각도에서 가까운 쪽으로 돈다. */
  const facing = (angle: number) => {
    const turn = angle - Math.PI / 2
    return turn + Math.round((spin - turn) / (Math.PI * 2)) * Math.PI * 2
  }
  let spin = 0
  let spinGoal: number | null = null
  const eye = { height: 3.6, distance: 20, shift: 0 }
  const goal = { ...eye }
  let wide = true
  let quality = 1

  function aim() {
    const picked = state.picked ? byKey.get(state.picked) : undefined
    const width = canvas.clientWidth
    const edge = root.getBoundingClientRect().left
    const letter = root.parentElement?.querySelector<HTMLElement>('.letter')
    const from = wide ? panel.getBoundingClientRect().right - edge : 0
    const to = wide && picked && letter ? letter.offsetLeft : width
    const free = Math.max(0.2, (to - from) / width)
    goal.shift = (from + to) / 2 - width / 2
    // 트리의 폭과 높이가 남은 자리에 들어오는 거리
    const half = Math.tan((camera.fov * Math.PI) / 360) * 2
    if (picked) {
      goal.distance = Math.max(wide ? 12 : 10, 4.4 / (half * camera.aspect * free))
      goal.height = Math.max(1.8, picked.home.y - picked.drop)
    } else {
      goal.distance = Math.max((wide ? 10.2 : 9) / half, (wide ? 9 : 7) / (half * camera.aspect * free))
      goal.height = 3.3
    }
    const mine = hangings.filter((item) => item.city === state.city)
    if (picked) spinGoal = facing(picked.angle)
    else if (mine.length) spinGoal = facing(mine.reduce((sum, item) => sum + item.angle, 0) / mine.length)
    else spinGoal = null
    room.showCity(picked?.city ?? state.city)
    if (calm) {
      Object.assign(eye, goal)
      if (spinGoal !== null) spin = spinGoal
    }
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
  const frontness = (item: Hanging) => Math.sin(item.angle - spin)

  function placeTag() {
    const named = byKey.get(pointed ?? state.hovered ?? '')
    const visible = named && named.key !== state.picked && frontness(named) > 0
    if (visible) {
      centerOf(named).project(camera)
      const box = root.getBoundingClientRect()
      const from = wide ? panel.getBoundingClientRect().right - box.left + 12 : 8
      const letter = wide && state.picked ? root.parentElement?.querySelector<HTMLElement>('.letter') : null
      const to = letter ? letter.offsetLeft - 12 : canvas.clientWidth - 8
      tag.textContent = named.label
      const half = tag.offsetWidth / 2
      const x = Math.min(to - half, Math.max(from + half, ((point.x + 1) / 2) * canvas.clientWidth))
      const y = ((1 - point.y) / 2) * canvas.clientHeight + (named.size * 640) / eye.distance
      tag.style.transform = `translate(${x}px, ${canvas.offsetTop + y}px) translateX(-50%)`
    }
    tag.style.visibility = visible ? 'visible' : 'hidden'
  }

  let last = 0
  let slowFrames = 0
  let dragging: { x: number; spin: number; moved: boolean } | null = null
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

    for (const axis of ['height', 'distance', 'shift'] as const) {
      const next = approach(eye[axis], goal[axis], rate(3.4))
      if (next !== eye[axis]) dirty = true
      eye[axis] = next
    }
    if (spinGoal !== null && !dragging) {
      const next = approach(spin, spinGoal, rate(3))
      if (next !== spin) dirty = true
      spin = next
    } else if (!calm && !dragging && !pointed && !state.hovered) {
      spin += IDLE_SPIN * delta
    }
    tree.rotation.y = spin
    camera.position.set(0, eye.height + eye.distance * 0.13, eye.distance)
    camera.lookAt(0, eye.height, 0)
    camera.setViewOffset(canvas.clientWidth, canvas.clientHeight, -eye.shift, 0, canvas.clientWidth, canvas.clientHeight)

    for (const item of hangings) {
      const big = item.key === state.picked || item.key === (pointed ?? state.hovered)
      const next = approach(item.scale, big ? 1.4 : state.shown.has(item.key) ? 1 : 0.4, rate(9))
      if (next === item.scale) continue
      item.scale = next
      item.group.scale.setScalar(next)
      dirty = true
    }
    if (!calm) {
      wind.value = now / 1000
      swingOrnaments(now / 1000)
      lightBulbs(now / 1000)
      room.move(now / 1000, delta)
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
  function setPointed(next: string | null) {
    if (next === pointed) return
    pointed = next
    canvas.style.cursor = next ? 'pointer' : ''
    dirty = true
  }

  canvas.addEventListener('pointerdown', (event) => {
    dragging = { x: event.clientX, spin, moved: false }
    canvas.setPointerCapture(event.pointerId)
  })
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) {
      setPointed(event.pointerType === 'mouse' ? hit(event) : null)
      return
    }
    const far = event.clientX - dragging.x
    if (Math.abs(far) > 6) dragging.moved = true
    if (!dragging.moved) return
    setPointed(null)
    canvas.style.cursor = 'grabbing'
    spinGoal = null
    spin = dragging.spin + far * 0.008
    dirty = true
  })
  const release = () => {
    dragging = null
    canvas.style.cursor = pointed ? 'pointer' : ''
  }
  canvas.addEventListener('pointerup', (event) => {
    const turned = dragging?.moved
    release()
    if (turned) return
    const key = hit(event)
    if (key) onPick(key)
    else if (state.picked) onClear()
  })
  canvas.addEventListener('pointercancel', release)
  canvas.addEventListener('pointerleave', () => setPointed(null))

  // ---- 시작과 정리 ----

  lightBulbs(0)
  swingOrnaments(0)
  resize()
  Object.assign(eye, goal)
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
      const moved = next.city !== state.city || next.picked !== state.picked
      state = next
      if (moved) {
        pointed = null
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
