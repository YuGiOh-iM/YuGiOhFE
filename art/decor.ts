// 화면 장식 그림(src/decor/*.webp)을 첫 화면과 같은 3D 트리로 만든다.
// 다시 만들기: npx vite 를 켜고 /art/ 를 열면 window.pictures에 { 파일 이름: data URL }이 생긴다.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { lightTexture, ornamentMaterials } from '../src/room/ornament'
import { createRandom } from '../src/room/random'
import type { Season } from '../src/room/season'
import {
  branchRadius,
  needleMaterial,
  starGeometry,
  TREE_BASE,
  TREE_HEIGHT,
  TREE_RADIUS,
  treeShape,
} from '../src/room/tree'

const random = createRandom(11)
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.05
const environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.02).texture
const materialOf = ornamentMaterials()
const needles = needleMaterial()
const { geometry: twig, twigs } = treeShape(random)
const glowMap = lightTexture(false)
const pictures: Record<string, string> = {}

function stage() {
  const scene = new THREE.Scene()
  scene.environment = environment
  scene.environmentIntensity = 0.55
  const key = new THREE.DirectionalLight('#fff4e6', 1.9)
  key.position.set(-3, 5, 7)
  scene.add(key, new THREE.HemisphereLight('#ffeede', '#3a2018', 0.35))
  const lights = new THREE.Group()
  scene.add(lights)
  return { scene, lights }
}

/** 전구 하나. 번지는 빛은 투명한 바탕에서도 보이게 겹쳐 그린다. */
function bulb(at: THREE.Vector3, size: number) {
  const group = new THREE.Group()
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(size, 12, 8),
    new THREE.MeshBasicMaterial({ color: '#fff3cf', toneMapped: false }),
  )
  group.add(core)
  for (const [scale, opacity] of [
    [15, 0.4],
    [6, 0.8],
  ] as const) {
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowMap,
        color: '#ffc25e',
        opacity,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    )
    halo.scale.setScalar(size * scale)
    halo.position.z = size * 2
    group.add(halo)
  }
  const hot = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowMap,
      color: '#fffbe8',
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  hot.scale.setScalar(size * 2.6)
  hot.position.z = size * 2.1
  group.add(hot)
  group.position.copy(at)
  return group
}

function ornament(season: Season, kind: number, size: number, at: THREE.Vector3) {
  const gold = new THREE.MeshStandardMaterial({ color: '#d9a441', metalness: 1, roughness: 0.28 })
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), materialOf(season, kind))
  ball.rotation.y = random(0, 6)
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.24, 20), gold)
  cap.position.y = 1.05
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 8, 24), gold)
  ring.position.y = 1.28
  const group = new THREE.Group()
  group.add(ball, cap, ring)
  group.scale.setScalar(size)
  group.position.copy(at)
  return group
}

/** 전구를 끈 그림과 전구만 있는 그림을 따로 저장해서, 화면에서 은은하게 밝혔다 어둡게 한다. */
function shoot(
  name: string,
  scene: THREE.Scene,
  lights: THREE.Group | null,
  camera: THREE.Camera,
  width: number,
  height: number,
) {
  renderer.setSize(width, height, false)
  const save = (file: string) => {
    renderer.render(scene, camera)
    pictures[file] = renderer.domElement.toDataURL('image/webp', 0.76)
  }
  if (lights) lights.visible = false
  save(name)
  if (!lights) return
  lights.visible = true
  // 솔잎에 가린 전구는 가린 채로 두려고 나머지는 깊이만 그린다
  scene.traverse((part) => {
    if (part instanceof THREE.Mesh && part.parent && !lights.getObjectById(part.id)) {
      const all = Array.isArray(part.material) ? part.material : [part.material]
      for (const material of all) material.colorWrite = false
    }
  })
  save(`${name}-lights`)
  scene.traverse((part) => {
    if (part instanceof THREE.Mesh) (part.material as THREE.Material).colorWrite = true
  })
}

/** 옆으로 이어 붙일 수 있는 솔가지 한 칸 */
function garland() {
  const SPAN = 12
  const { scene, lights } = stage()
  const sag = (x: number) => -0.75 * Math.sin(((((x % (SPAN / 2)) + SPAN / 2) % (SPAN / 2)) / (SPAN / 2)) * Math.PI)
  const placer = new THREE.Object3D()
  const matrices: THREE.Matrix4[] = []
  const tints: THREE.Color[] = []
  const COUNT = 520
  for (let i = 0; i < COUNT; i++) {
    const x = ((i + random(0, 1)) / COUNT) * SPAN
    const angle = random(0, Math.PI * 2)
    const way = random(0, 1) > 0.5 ? 1 : -1
    const at = new THREE.Vector3(x, sag(x), 0)
    const out = new THREE.Vector3(way * random(0.5, 1), Math.sin(angle) * 0.75, Math.cos(angle) * 0.75)
    const tint = new THREE.Color()
      .setHSL(random(0.36, 0.42), random(0.12, 0.3), 0.24 + 0.42 * Math.max(0, out.z))
      .multiplyScalar(1.35)
    for (const shift of [-SPAN, 0, SPAN]) {
      placer.position.copy(at).setX(x + shift)
      placer.lookAt(placer.position.clone().add(out))
      placer.scale.setScalar(0.92)
      placer.updateMatrix()
      matrices.push(placer.matrix.clone())
      tints.push(tint)
    }
  }
  const branches = new THREE.InstancedMesh(twig, needles, matrices.length)
  matrices.forEach((matrix, i) => branches.setMatrixAt(i, matrix))
  tints.forEach((tint, i) => branches.setColorAt(i, tint))
  branches.frustumCulled = false
  scene.add(branches)
  for (let i = 0; i < 15; i++) {
    const x = ((i + 0.5) / 15) * SPAN
    lights.add(bulb(new THREE.Vector3(x, sag(x) + ((i % 3) - 1) * 0.28, 0.75), 0.075))
  }
  const balls: [number, Season, number, number][] = [
    [1.5, 'autumn', 0, 0.36],
    [3.4, 'spring', 1, 0.3],
    [4.7, 'autumn', 3, 0.27],
    [7.4, 'spring', 4, 0.36],
    [9.1, 'autumn', 2, 0.33],
    [10.6, 'summer', 1, 0.28],
  ]
  for (const [x, season, kind, size] of balls)
    scene.add(ornament(season, kind, size, new THREE.Vector3(x, sag(x) - 0.42 - size, 0.7)))
  const camera = new THREE.OrthographicCamera(0, SPAN, 0.85, -2.15, -10, 10)
  camera.position.z = 5
  shoot('garland', scene, lights, camera, 1920, 480)
}

function tree() {
  const { scene, lights } = stage()
  const branches = new THREE.InstancedMesh(twig, needles, twigs.length)
  twigs.forEach(({ matrix, tint }, i) => {
    branches.setMatrixAt(i, matrix)
    branches.setColorAt(i, tint)
  })
  branches.frustumCulled = false
  const core = new THREE.Mesh(
    new THREE.ConeGeometry(TREE_RADIUS * 0.62, TREE_HEIGHT * 0.9, 24),
    new THREE.MeshStandardMaterial({ color: '#04190f', roughness: 1, envMapIntensity: 0 }),
  )
  core.position.y = TREE_BASE + TREE_HEIGHT * 0.43
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.26, 1, 14),
    new THREE.MeshStandardMaterial({ color: '#4a2a18', roughness: 0.9 }),
  )
  trunk.position.y = 0.2
  const star = new THREE.Mesh(
    starGeometry(),
    new THREE.MeshStandardMaterial({
      color: '#ffc95c',
      metalness: 1,
      roughness: 0.22,
      emissive: '#ff9d1e',
      emissiveIntensity: 0.55,
      flatShading: true,
    }),
  )
  star.position.y = TREE_BASE + TREE_HEIGHT + 0.45
  scene.add(branches, core, trunk, star)
  for (let i = 0; i < 64; i++) {
    const t = ((i + 0.5) / 64) * 0.95
    const angle = t * 5.6 * Math.PI * 2
    const r = branchRadius(t) + 0.06
    lights.add(
      bulb(new THREE.Vector3(Math.cos(angle) * r, TREE_BASE + TREE_HEIGHT * t - 0.16 * r, Math.sin(angle) * r), 0.05),
    )
  }
  const seasons: Season[] = ['autumn', 'spring', 'autumn', 'summer', 'spring']
  for (let i = 0; i < 17; i++) {
    const t = 0.04 + (0.74 * (1 - Math.sqrt(1 - (0.9 * (i + 0.5)) / 17))) / (1 - Math.sqrt(0.1))
    const angle = Math.PI / 2 + (((i * 0.618 + 0.3) % 1) - 0.5) * 2.5
    const size = random(0.17, 0.27)
    const r = branchRadius(t) + size * 0.35
    const at = new THREE.Vector3(Math.cos(angle) * r, TREE_BASE + TREE_HEIGHT * t - 0.15 * r, Math.sin(angle) * r)
    scene.add(ornament(seasons[i % 5]!, i % 5, size, at))
  }
  const camera = new THREE.PerspectiveCamera(24, 0.74, 0.1, 80)
  camera.position.set(0, 4.6, 18.6)
  camera.lookAt(0, 3.45, 0)
  shoot('tree', scene, lights, camera, 888, 1200)
}

function balls() {
  const camera = new THREE.OrthographicCamera(-1.12, 1.12, 1.5, -1.12, -10, 10)
  camera.position.z = 5
  for (const [season, kind] of [
    ['spring', 1],
    ['summer', 1],
    ['autumn', 0],
    ['winter', 4],
  ] as const) {
    const { scene } = stage()
    scene.add(ornament(season, kind, 1, new THREE.Vector3()))
    shoot(`ornament-${season}`, scene, null, camera, 112, 131)
  }
}

garland()
tree()
balls()
Object.assign(window, { pictures })
