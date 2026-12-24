// 목록과 편지에 쓰는 장식 그림(src/decor/ornament-*.webp)을 첫 화면 트리와 같은 재질로 만든다.
// 다시 만들기: npx vite 를 켜고 /art/ 를 열면 window.pictures에 { 파일 이름: data URL }이 생긴다.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { ornamentMaterials } from '../src/room/ornament'
import type { Season } from '../src/room/season'

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.05
renderer.setSize(112, 131, false)
const environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.02).texture
const materialOf = ornamentMaterials()

function ornament(season: Season, kind: number) {
  const gold = new THREE.MeshStandardMaterial({ color: '#d9a441', metalness: 1, roughness: 0.28 })
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), materialOf(season, kind))
  ball.rotation.y = 1.2
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.24, 20), gold)
  cap.position.y = 1.05
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 8, 24), gold)
  ring.position.y = 1.28
  const group = new THREE.Group()
  group.add(ball, cap, ring)
  return group
}

const camera = new THREE.OrthographicCamera(-1.12, 1.12, 1.5, -1.12, -10, 10)
camera.position.z = 5
const pictures = Object.fromEntries(
  (
    [
      ['spring', 1],
      ['summer', 1],
      ['autumn', 0],
      ['winter', 4],
    ] as const
  ).map(([season, kind]) => {
    const scene = new THREE.Scene()
    scene.environment = environment
    scene.environmentIntensity = 0.55
    const key = new THREE.DirectionalLight('#fff4e6', 1.9)
    key.position.set(-3, 5, 7)
    scene.add(key, new THREE.HemisphereLight('#ffeede', '#3a2018', 0.35), ornament(season, kind))
    renderer.render(scene, camera)
    return [`ornament-${season}`, renderer.domElement.toDataURL('image/webp', 0.76)]
  }),
)
Object.assign(window, { pictures })
