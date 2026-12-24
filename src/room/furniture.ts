import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { lightTexture } from './ornament'
import type { Random } from './random'

/** 시 경계. 통계청 행정구역 경계(2018)를 단순화했다. */
export type CityShape = { name: string; at: number[]; polys: number[][][] }

const matte = (color: string, roughness = 0.85) =>
  new THREE.MeshStandardMaterial({ color, roughness, envMapIntensity: 0.5 })

const WALL_HEIGHT = 9.3
/** 두 벽이 만나는 구석. 방은 이 구석에서 양쪽으로 뻗는다. */
const CORNER = { x: -7.2, z: -7 }
const TRACK = 3.75

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) {
  const made = new THREE.Mesh(geometry, material)
  made.position.set(x, y, z)
  made.castShadow = made.receiveShadow = true
  return made
}

const box = (w: number, h: number, d: number, material: THREE.Material, x = 0, y = 0, z = 0) =>
  mesh(new THREE.BoxGeometry(w, h, d), material, x, y, z)

const soft = (w: number, h: number, d: number, material: THREE.Material, x = 0, y = 0, z = 0) =>
  mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(w, h, d) * 0.28), material, x, y, z)

function drawn(width: number, height: number, draw: (pen: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

function floorTexture(random: Random) {
  const texture = drawn(1024, 1024, (pen) => {
    for (let row = 0; row < 8; row++) {
      let x = -random(0, 300)
      while (x < 1024) {
        const width = random(300, 520)
        pen.fillStyle = `hsl(${random(20, 26)} ${random(50, 60)}% ${random(33, 41)}%)`
        pen.fillRect(x, row * 128, width, 128)
        pen.strokeStyle = 'rgb(60 22 8 / 0.12)'
        pen.lineWidth = 2
        for (let grain = 0; grain < 7; grain++) {
          const y = row * 128 + random(8, 120)
          pen.beginPath()
          pen.moveTo(x, y)
          pen.bezierCurveTo(x + width / 3, y + random(-8, 8), x + width / 1.5, y + random(-8, 8), x + width, y)
          pen.stroke()
        }
        pen.fillStyle = 'rgb(50 18 6 / 0.55)'
        pen.fillRect(x, row * 128, 3, 128)
        x += width
      }
      pen.fillRect(0, row * 128, 1024, 3)
    }
  })
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(3, 3)
  return texture
}

/** 창밖의 눈 덮인 수원화성 밤 풍경 */
const nightView = () =>
  drawn(512, 768, (pen) => {
    const sky = pen.createLinearGradient(0, 0, 0, 768)
    sky.addColorStop(0, '#0c1c44')
    sky.addColorStop(0.6, '#2c4a86')
    sky.addColorStop(1, '#7f8fc0')
    pen.fillStyle = sky
    pen.fillRect(0, 0, 512, 768)
    pen.fillStyle = '#fff4d2'
    pen.beginPath()
    pen.arc(390, 130, 34, 0, 7)
    pen.fill()
    const hill = (y: number, rise: number, color: string) => {
      pen.fillStyle = color
      pen.beginPath()
      pen.moveTo(0, 768)
      pen.lineTo(0, y)
      pen.bezierCurveTo(150, y - rise, 300, y + rise, 512, y - rise * 0.6)
      pen.lineTo(512, 768)
      pen.fill()
    }
    hill(470, 60, '#4c639c')
    hill(560, 40, '#8ea0cd')
    // 성문: 돌로 쌓은 아래와 두 겹 기와지붕
    pen.fillStyle = '#5a5470'
    pen.fillRect(60, 540, 392, 90)
    pen.fillStyle = '#ffc46b'
    pen.beginPath()
    pen.arc(256, 600, 34, Math.PI, 0)
    pen.fillRect(222, 598, 68, 40)
    pen.fill()
    const roof = (y: number, half: number, high: number) => {
      pen.fillStyle = '#2b2440'
      pen.beginPath()
      pen.moveTo(256 - half, y - 6)
      pen.quadraticCurveTo(256 - half * 0.7, y - 8, 256 - half * 0.6, y - high)
      pen.lineTo(256 + half * 0.6, y - high)
      pen.quadraticCurveTo(256 + half * 0.7, y - 8, 256 + half, y - 6)
      pen.lineTo(256 + half * 0.9, y + 8)
      pen.lineTo(256 - half * 0.9, y + 8)
      pen.fill()
      pen.fillStyle = '#eef2ff'
      pen.fillRect(256 - half * 0.62, y - high - 7, half * 1.24, 11)
    }
    pen.fillStyle = '#ffb95a'
    pen.fillRect(170, 486, 172, 54)
    pen.fillRect(190, 420, 132, 36)
    pen.fillStyle = '#7a2430'
    for (let x = 170; x <= 342; x += 34) pen.fillRect(x - 4, 486, 8, 54)
    for (let x = 190; x <= 322; x += 33) pen.fillRect(x - 4, 420, 8, 36)
    roof(486, 142, 34)
    roof(420, 116, 44)
    hill(660, 24, '#e8edfb')
    for (const [x, y, size] of [[40, 700, 90], [110, 730, 60], [440, 705, 100], [500, 730, 70]] as const) {
      for (let tier = 0; tier < 3; tier++) {
        pen.fillStyle = tier % 2 ? '#2a5a58' : '#214a4c'
        pen.beginPath()
        pen.moveTo(x, y - size * (1.5 - tier * 0.1) + tier * size * 0.35)
        pen.lineTo(x - size * (0.25 + tier * 0.1), y - size * 0.75 + tier * size * 0.38)
        pen.lineTo(x + size * (0.25 + tier * 0.1), y - size * 0.75 + tier * size * 0.38)
        pen.fill()
      }
    }
  })

function windowFrame(random: Random) {
  const W = 3.1
  const H = 4.7
  const group = new THREE.Group()
  const wood = matte('#fff7ec', 0.6)
  const view = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: nightView() }))
  view.position.z = 0.03
  group.add(view)
  for (const x of [-W / 2, 0, W / 2]) group.add(box(x ? 0.24 : 0.1, H + 0.2, 0.22, wood, x, 0, 0.1))
  for (const y of [-H / 2, 0.5, H / 2]) group.add(box(W + 0.24, y === 0.5 ? 0.1 : 0.24, 0.22, wood, 0, y, 0.1))
  group.add(box(W + 0.8, 0.16, 0.6, wood, 0, -H / 2 - 0.18, 0.28))
  const drift = mesh(new THREE.SphereGeometry(1, 24, 12), matte('#f6f8ff'), -0.7, -H / 2 + 0.1, 0.12)
  drift.scale.set(0.9, 0.24, 0.1)
  group.add(drift)
  // 커튼은 물결 모양 판을 양쪽에 건다
  const cloth = matte('#a3182a', 0.95)
  cloth.side = THREE.DoubleSide
  for (const side of [-1, 1]) {
    const curtain = new THREE.PlaneGeometry(1.15, H + 1.3, 40, 12)
    const at = curtain.getAttribute('position')
    for (let i = 0; i < at.count; i++) {
      const u = at.getX(i)
      const y = at.getY(i)
      const tie = Math.exp(-((y + 0.9) ** 2) / 1.3)
      at.setXYZ(i, u * (1 - tie * 0.45) + side * tie * 0.24, y, Math.sin(u * 27) * 0.09 * (1 - tie * 0.4))
    }
    curtain.computeVertexNormals()
    group.add(mesh(curtain, cloth, side * (W / 2 + 0.42), -0.1, 0.42))
    group.add(box(0.72, 0.13, 0.3, matte('#e2ac4a', 0.4), side * (W / 2 + 0.64), -1, 0.44))
  }
  const rod = mesh(new THREE.CylinderGeometry(0.06, 0.06, W + 2.6, 12), matte('#c98f33', 0.35), 0, H / 2 + 0.55, 0.42)
  rod.rotation.z = Math.PI / 2
  group.add(rod)

  const flakes = new Float32Array(70 * 3)
  for (let i = 0; i < flakes.length; i += 3)
    flakes.set([random(-W / 2, W / 2), random(-H / 2, H / 2), random(0.05, 0.09)], i)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(flakes, 3))
  const snow = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ size: 0.12, map: lightTexture(false), transparent: true, depthWrite: false }),
  )
  group.add(snow)
  const fall = (delta: number) => {
    const at = geometry.getAttribute('position')
    for (let i = 0; i < at.count; i++) {
      const y = at.getY(i) - delta * (0.35 + (i % 5) * 0.09)
      at.setY(i, y < -H / 2 ? H / 2 : y)
    }
    at.needsUpdate = true
  }
  return { group, fall }
}

/** 벽에 건 경기도 지도. 고른 시를 금색으로 칠한다. */
function wallMap(cities: CityShape[], festive: ReadonlySet<string>) {
  const size = 768
  let current = ''
  const draw = (pen: CanvasRenderingContext2D) => {
    pen.fillStyle = '#f7ecd6'
    pen.fillRect(0, 0, size, size)
    pen.lineJoin = 'round'
    const place = (x: number, y: number) => [size / 2 + (x - 0.45) * 53, size / 2 - (y + 0.3) * 53] as const
    const paint = (city: CityShape) => {
      pen.fillStyle = city.name === current ? '#f0b13c' : festive.has(city.name) ? '#1d6b50' : '#cbd2b4'
      pen.strokeStyle = '#f7ecd6'
      pen.lineWidth = 4
      for (const poly of city.polys) {
        pen.beginPath()
        for (const [x = 0, y = 0] of poly) pen.lineTo(...place(x, y))
        pen.closePath()
        pen.fill()
        pen.stroke()
      }
    }
    cities.forEach(paint)
    const picked = cities.find((city) => city.name === current)
    if (picked) {
      const [x, y] = place(picked.at[0] ?? 0, picked.at[1] ?? 0)
      pen.font = "800 62px 'Pretendard Variable', sans-serif"
      pen.textAlign = 'center'
      pen.lineWidth = 14
      pen.strokeStyle = '#f7ecd6'
      pen.strokeText(picked.name, x, y - 34)
      pen.fillStyle = '#990018'
      pen.fillText(picked.name, x, y - 34)
      pen.beginPath()
      pen.arc(x, y, 13, 0, 7)
      pen.fill()
    }
  }
  const texture = drawn(size, size, draw)
  const group = new THREE.Group()
  const paper = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 2.9),
    new THREE.MeshStandardMaterial({ map: texture, roughness: 0.8 }),
  )
  paper.position.z = 0.13
  group.add(box(3.25, 3.25, 0.2, matte('#6b3a1c', 0.5)), paper)
  return {
    group,
    show(city: string) {
      if (city === current) return
      current = city
      draw((texture.image as HTMLCanvasElement).getContext('2d')!)
      texture.needsUpdate = true
    },
  }
}

function fireplace() {
  const group = new THREE.Group()
  const brick = matte('#b4533c')
  const stone = matte('#fbf1e2', 0.6)
  group.add(
    box(1, 2.7, 1.1, brick, -1.5, 1.35, 0.55),
    box(1, 2.7, 1.1, brick, 1.5, 1.35, 0.55),
    box(4, 0.75, 1.1, brick, 0, 3.05, 0.55),
    box(4.6, 0.26, 1.5, stone, 0, 3.55, 0.65),
    box(4.4, 0.22, 1.9, stone, 0, 0.11, 0.75),
    box(2, 2.7, 0.1, matte('#2a1210'), 0, 1.35, 0.1),
  )
  const joint = matte('#d98a6c')
  for (let row = 0; row < 7; row++)
    for (const side of [-1.5, 1.5]) group.add(box(1.01, 0.03, 1.11, joint, side, 0.45 + row * 0.38, 0.55))
  const log = matte('#5b341d')
  for (const [x, y, turn] of [[-0.3, 0.38, 0.2], [0.3, 0.38, -0.2], [0, 0.62, 0.05]] as const) {
    const wood = mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.3, 10), log, x, y, 0.6)
    wood.rotation.set(0, turn, Math.PI / 2)
    group.add(wood)
  }
  const flames = [-0.36, 0.02, 0.38].map((x, i) => {
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.27, i === 1 ? 1.35 : 0.95, 12),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(i === 1 ? 2 : 1.7, i === 1 ? 0.85 : 0.45, 0.1) }),
    )
    flame.position.set(x, i === 1 ? 1.2 : 1, 0.6)
    group.add(flame)
    return flame
  })
  // 선반에 건 양말과 초
  const cuff = matte('#fff8ee')
  for (const [x, color] of [[-1.35, '#990018'], [0, '#0e5a43'], [1.35, '#990018']] as const) {
    const wool = matte(color, 0.95)
    const foot = soft(0.62, 0.34, 0.3, wool, x + 0.14, 2.34, 1.32)
    group.add(soft(0.36, 0.9, 0.28, wool, x, 2.75, 1.32), foot, soft(0.46, 0.24, 0.36, cuff, x, 3.2, 1.32))
  }
  const wax = matte('#fff3dc', 0.5)
  const fire = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.4, 0.8) })
  for (const [x, h] of [[-1.7, 0.7], [-1.35, 0.45], [1.65, 0.6]] as const) {
    group.add(mesh(new THREE.CylinderGeometry(0.12, 0.13, h, 16), wax, x, 3.68 + h / 2, 0.7))
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), fire)
    tip.scale.y = 1.7
    tip.position.set(x, 3.68 + h + 0.12, 0.7)
    group.add(tip)
  }
  const light = new THREE.PointLight('#ff8a3c', 13, 11, 1.8)
  light.position.set(0, 1.3, 1.9)
  group.add(light)
  return { group, flames, light }
}

function armchair() {
  const group = new THREE.Group()
  const cloth = matte('#0f5f49', 0.95)
  const pillow = matte('#f4e4c8', 0.95)
  group.add(
    soft(2.3, 0.7, 2, cloth, 0, 0.75, 0),
    soft(2.3, 2.1, 0.6, cloth, 0, 1.75, -0.85),
    soft(0.55, 1.35, 2, cloth, -1.15, 1, 0),
    soft(0.55, 1.35, 2, cloth, 1.15, 1, 0),
    soft(1.7, 0.4, 1.6, matte('#17735a', 0.95), 0, 1.22, 0.15),
  )
  const cushion = soft(1, 1, 0.38, pillow, 0.1, 1.85, -0.3)
  cushion.rotation.set(-0.25, 0.1, 0.14)
  group.add(cushion)
  for (const x of [-1, 1]) for (const z of [-0.75, 0.75]) group.add(box(0.14, 0.42, 0.14, matte('#5a3018'), x, 0.21, z))
  return group
}

function lamp() {
  const group = new THREE.Group()
  const brass = matte('#c98f33', 0.35)
  group.add(
    mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.1, 24), brass, 0, 0.05),
    mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.2, 12), brass, 0, 2.1),
  )
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.82, 0.95, 28, 1, true),
    new THREE.MeshStandardMaterial({
      color: '#ffe2ae',
      emissive: '#ffb35c',
      emissiveIntensity: 0.55,
      side: THREE.DoubleSide,
    }),
  )
  shade.position.y = 4.45
  const light = new THREE.PointLight('#ffb866', 7, 10, 1.7)
  light.position.y = 4.3
  group.add(shade, light)
  return group
}

function bookshelf(random: Random) {
  const group = new THREE.Group()
  const wood = matte('#8a4b26', 0.6)
  for (const y of [0.1, 1.3, 2.5, 3.7]) group.add(box(2.7, 0.12, 0.9, wood, 0, y, 0.45))
  for (const x of [-1.35, 1.35]) group.add(box(0.12, 3.75, 0.9, wood, x, 1.85, 0.45))
  group.add(box(2.7, 3.7, 0.06, matte('#6d3a1d'), 0, 1.85, 0.03))
  const covers = ['#990018', '#0e5a43', '#e0a02c', '#f3e6d6', '#1d6f86', '#7a2430'].map((color) => matte(color))
  for (const y of [0.16, 1.36, 2.56])
    for (let x = -1.2; x < 0.95; ) {
      const thick = random(0.13, 0.24)
      const high = random(0.68, 0.98)
      if (random() > 0.14)
        group.add(box(thick * 0.92, high, 0.6, covers[Math.floor(random(0, 5.99))]!, x + thick / 2, y + high / 2, 0.46))
      x += thick
    }
  const pot = mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.42, 18), matte('#f3e6d6'), 0.7, 3.97, 0.45)
  const leaf = matte('#1f7a4d')
  group.add(pot)
  for (let i = 0; i < 9; i++) {
    const blade = mesh(new THREE.SphereGeometry(0.2, 10, 8), leaf, 0.7, 4.4, 0.45)
    blade.scale.set(0.5, 1.7, 0.25)
    blade.rotation.set(random(-0.7, 0.7), random(0, 6), random(-0.8, 0.8))
    blade.translateY(0.16)
    group.add(blade)
  }
  return group
}

/** 천장 아래로 늘어뜨린 꼬마전구 */
function stringLights(from: THREE.Vector3, to: THREE.Vector3, swags: number) {
  const group = new THREE.Group()
  const path = Array.from({ length: swags * 14 + 1 }, (_, i) => {
    const t = i / (swags * 14)
    const at = from.clone().lerp(to, t)
    at.y -= Math.abs(Math.sin(t * swags * Math.PI)) * 0.75
    return at
  })
  const wire = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), path.length * 2, 0.022, 5)
  const bulbs = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.075, 10, 8),
    new THREE.MeshBasicMaterial({ toneMapped: false }),
    path.length,
  )
  const matrix = new THREE.Matrix4()
  const tints = [new THREE.Color(5, 2.9, 1.1), new THREE.Color(4.4, 3.6, 2.2)]
  path.forEach((at, i) => {
    bulbs.setMatrixAt(i, matrix.makeTranslation(at.x, at.y - 0.1, at.z))
    bulbs.setColorAt(i, tints[i % 2]!)
  })
  group.add(new THREE.Mesh(wire, matte('#23402f')), bulbs)
  return group
}

function present(size: number, paper: string, ribbon: string) {
  const group = new THREE.Group()
  const tie = matte(ribbon, 0.45)
  const high = size * 0.82
  group.add(
    box(size, high, size, matte(paper, 0.6), 0, high / 2),
    box(size * 1.02, high * 1.01, size * 0.18, tie, 0, high / 2),
    box(size * 0.18, high * 1.01, size * 1.02, tie, 0, high / 2),
  )
  for (const side of [-1, 1]) {
    const loop = mesh(new THREE.TorusGeometry(size * 0.17, size * 0.055, 8, 18), tie, side * size * 0.16, high + size * 0.12)
    loop.rotation.set(0.3, side * 0.5, side * 0.5)
    group.add(loop)
  }
  return group
}

/** 트리를 도는 장난감 기차. 앞에서부터 기관차와 선물을 실은 칸 셋. */
function train() {
  const red = matte('#b3121f', 0.4)
  const gold = matte('#e2ac4a', 0.35)
  const green = matte('#0e5a43', 0.45)
  const dark = matte('#2a1a16', 0.6)
  const wheels = (group: THREE.Group) => {
    for (const x of [-0.3, 0.3])
      for (const z of [-0.27, 0.27]) {
        const wheel = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.07, 18), gold, x, 0.14, z)
        wheel.rotation.x = Math.PI / 2
        group.add(wheel)
      }
  }
  const engine = new THREE.Group()
  const boiler = mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.7, 20), red, 0.18, 0.5, 0)
  boiler.rotation.z = Math.PI / 2
  engine.add(
    soft(1, 0.18, 0.5, dark, 0, 0.24),
    boiler,
    soft(0.42, 0.68, 0.54, green, -0.3, 0.62),
    soft(0.54, 0.1, 0.64, red, -0.3, 0.99),
    mesh(new THREE.CylinderGeometry(0.11, 0.07, 0.34, 14), gold, 0.36, 0.84, 0),
    mesh(new THREE.SphereGeometry(0.09, 12, 8), gold, 0.08, 0.76, 0),
  )
  wheels(engine)
  const cars = [['#f3e6d6', '#990018'], ['#1d6f86', '#f4c76d'], ['#990018', '#f3e6d6']].map(([paper, ribbon], i) => {
    const car = new THREE.Group()
    const gift = present(0.42, paper!, ribbon!)
    gift.position.y = 0.42
    car.add(soft(0.86, 0.3, 0.52, i % 2 ? red : green, 0, 0.36), soft(0.9, 0.06, 0.56, gold, 0, 0.5), gift)
    wheels(car)
    return car
  })
  const all = [engine, ...cars]
  const move = (turn: number) =>
    all.forEach((car, i) => {
      const angle = turn - i * 0.285 - (i ? 0.02 : 0)
      car.position.set(Math.cos(angle) * TRACK, 0.13, Math.sin(angle) * TRACK)
      car.rotation.y = -angle - Math.PI / 2
    })
  move(1.9)
  return { cars: all, move }
}

function rug(random: Random) {
  const group = new THREE.Group()
  const wool = drawn(1024, 1024, (pen) => {
    pen.fillStyle = '#f4ede4'
    pen.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 16000; i++) {
      const x = random(0, 1024)
      const y = random(0, 1024)
      pen.strokeStyle = random() > 0.5 ? 'rgb(255 255 255 / 0.8)' : 'rgb(190 172 156 / 0.38)'
      pen.lineWidth = 2
      pen.beginPath()
      pen.moveTo(x, y)
      pen.lineTo(x + random(-9, 9), y + random(-9, 9))
      pen.stroke()
    }
    pen.strokeStyle = 'rgb(153 0 24 / 0.85)'
    pen.lineWidth = 16
    pen.beginPath()
    pen.arc(512, 512, 484, 0, 7)
    pen.stroke()
  })
  const base = mesh(
    new THREE.CylinderGeometry(5, 5.05, 0.08, 96),
    new THREE.MeshStandardMaterial({ map: wool, roughness: 1, envMapIntensity: 0.3 }),
    0,
    0.04,
  )
  base.castShadow = false
  group.add(base)
  const iron = matte('#8f3a22', 0.5)
  for (const r of [TRACK - 0.25, TRACK + 0.25]) {
    const rail = mesh(new THREE.TorusGeometry(r, 0.035, 8, 120), iron, 0, 0.15)
    rail.rotation.x = Math.PI / 2
    group.add(rail)
  }
  const count = 54
  const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.74, 0.05, 0.12), matte('#6b3a1c'), count)
  const placer = new THREE.Object3D()
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2
    placer.position.set(Math.cos(angle) * TRACK, 0.1, Math.sin(angle) * TRACK)
    placer.rotation.y = -angle
    placer.updateMatrix()
    sleepers.setMatrixAt(i, placer.matrix)
  }
  sleepers.receiveShadow = true
  group.add(sleepers)
  const gifts = [
    [0.85, '#990018', '#f4c76d', 1.75, 1.85],
    [0.62, '#f3e6d6', '#990018', 2.35, 0.95],
    [0.7, '#0e5a43', '#f3e6d6', 0.2, 2.6],
    [0.95, '#1d6f86', '#f3e6d6', -1.55, 1.95],
    [0.55, '#e0a02c', '#990018', -0.75, 2.55],
    [0.6, '#990018', '#f3e6d6', -2.45, 1],
  ] as const
  gifts.forEach(([size, paper, ribbon, x, z], i) => {
    const gift = present(size, paper, ribbon)
    gift.position.set(x, 0.08, z)
    gift.rotation.y = i * 0.7 + 0.3
    group.add(gift)
  })
  return group
}

/** 트리를 세울 방. 벽 두 면만 짓고 카메라 쪽은 비운다. */
export function buildRoom(cities: CityShape[], festive: ReadonlySet<string>, random: Random) {
  const room = new THREE.Group()
  room.rotation.y = -0.38
  const plaster = matte('#d9a066', 0.95)
  const panel = matte('#e9cfa8', 0.75)
  const trim = matte('#f3dfc0', 0.6)
  const long = 30

  const floor = mesh(
    new THREE.PlaneGeometry(long * 1.4, long * 1.4),
    new THREE.MeshStandardMaterial({ map: floorTexture(random), roughness: 0.55, envMapIntensity: 0.6 }),
  )
  floor.rotation.x = -Math.PI / 2
  room.add(floor)

  /** 벽 한 면. x는 구석에서부터의 거리, z는 벽에서 방 안쪽 */
  const wall = () => {
    const side = new THREE.Group()
    side.add(
      box(long, WALL_HEIGHT, 0.2, plaster, long / 2, WALL_HEIGHT / 2, -0.1),
      box(long, 2.3, 0.08, panel, long / 2, 1.15, 0.04),
      box(long, 0.16, 0.2, trim, long / 2, 2.34, 0.08),
      box(long, 0.4, 0.16, trim, long / 2, 0.2, 0.08),
      box(long, 0.34, 0.34, trim, long / 2, WALL_HEIGHT - 0.1, 0.1),
    )
    for (let x = 1; x < long; x += 1.5) side.add(box(0.1, 2.1, 0.06, trim, x, 1.2, 0.09))
    room.add(side)
    return side
  }
  const right = wall()
  right.position.set(CORNER.x, 0, CORNER.z)
  const left = wall()
  left.position.set(CORNER.x, 0, CORNER.z + long)
  left.rotation.y = Math.PI / 2

  const put = (side: THREE.Group, item: THREE.Object3D, x: number, y = 0, z = 0) => {
    item.position.set(x, y, z)
    side.add(item)
  }
  const windows = [windowFrame(random), windowFrame(random)] as const
  put(right, windows[0].group, 3.1, 5.05)
  put(left, windows[1].group, long - 3.7, 5.05)
  const map = wallMap(cities, festive)
  const hearth = fireplace()
  put(right, hearth.group, 13, 0)
  put(right, map.group, 13, 6, 0.12)
  put(right, bookshelf(random), 8.4, 0)
  put(left, bookshelf(random), long - 7.6, 0)
  const chair = armchair()
  chair.position.set(8, 0, -2.6)
  chair.rotation.y = -0.75
  const stand = lamp()
  stand.position.set(-5.6, 0, -5.4)
  room.add(chair, stand)
  room.add(
    stringLights(
      new THREE.Vector3(CORNER.x + 0.2, WALL_HEIGHT - 0.5, CORNER.z + 0.3),
      new THREE.Vector3(CORNER.x + 24, WALL_HEIGHT - 0.5, CORNER.z + 0.3),
      7,
    ),
    stringLights(
      new THREE.Vector3(CORNER.x + 0.3, WALL_HEIGHT - 0.5, CORNER.z + 0.2),
      new THREE.Vector3(CORNER.x + 0.3, WALL_HEIGHT - 0.5, CORNER.z + 14),
      4,
    ),
  )

  const toy = train()
  const group = new THREE.Group()
  group.add(room, rug(random), ...toy.cars)
  return {
    group,
    showCity: map.show,
    /** 눈, 난롯불, 기차를 움직인다. */
    move(seconds: number, delta: number) {
      for (const { fall } of windows) fall(delta)
      hearth.flames.forEach((flame, i) => {
        flame.scale.set(1, 1 + 0.16 * Math.sin(seconds * (7 + i * 1.7) + i), 1)
      })
      hearth.light.intensity = 13 + 3 * Math.sin(seconds * 6.3) * Math.sin(seconds * 2.9)
      toy.move(1.9 + seconds * 0.16)
    },
  }
}
