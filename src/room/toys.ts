import * as THREE from 'three'
import treeUrl from './assets/tree.glb?url'
import { loadModel } from './room'

const TRACK = 3.75
/** 트리에 매다는 장난감. art/blender/tree.py에서 만들었고, 고리가 원점에 있다. */
export const TOYS = ['santa', 'snowman', 'gingerbread', 'cane', 'bells', 'reindeer', 'stocking'] as const

/** 기차 밑에 깔리는 부드러운 그림자 */
function softShadow() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const pen = canvas.getContext('2d')!
  const shade = pen.createRadialGradient(32, 32, 0, 32, 32, 32)
  shade.addColorStop(0, 'rgb(40 12 4 / 0.75)')
  shade.addColorStop(0.5, 'rgb(40 12 4 / 0.45)')
  shade.addColorStop(1, 'rgb(40 12 4 / 0)')
  pen.fillStyle = shade
  pen.fillRect(0, 0, 64, 64)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false })
}

function railway() {
  const group = new THREE.Group()
  const iron = new THREE.MeshStandardMaterial({ color: '#c9973f', metalness: 0.7, roughness: 0.35 })
  for (const r of [TRACK - 0.23, TRACK + 0.23]) {
    const rail = new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 8, 140), iron)
    rail.rotation.x = Math.PI / 2
    rail.position.y = 0.2
    group.add(rail)
  }
  const COUNT = 64
  const sleepers = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.74, 0.07, 0.15),
    new THREE.MeshStandardMaterial({ color: '#7a4421', roughness: 0.75 }),
    COUNT,
  )
  const placer = new THREE.Object3D()
  for (let i = 0; i < COUNT; i++) {
    const angle = (i / COUNT) * Math.PI * 2
    placer.position.set(Math.cos(angle) * TRACK, 0.145, Math.sin(angle) * TRACK)
    placer.rotation.y = -angle
    placer.updateMatrix()
    sleepers.setMatrixAt(i, placer.matrix)
  }
  group.add(sleepers)
  group.traverse((part) => (part.receiveShadow = true))
  return group
}

/** 트리 장식, 별, 줄기, 기차를 불러온다. */
export async function loadToys() {
  const pick = await loadModel(treeUrl)
  const painted = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.35 })
  const take = (name: string) => {
    const mesh = pick(name)
    mesh.material = painted
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }
  const star = take('star')
  star.material = new THREE.MeshStandardMaterial({
    color: '#ffc94d', metalness: 0.75, roughness: 0.28, emissive: '#ff9d1f', emissiveIntensity: 0.35,
  })
  const shadow = softShadow()
  const cars = ['engine', 'wagon-tree', 'wagon-gift', 'wagon-candy'].map((name) => {
    const car = new THREE.Group()
    const below = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.15), shadow)
    below.rotation.x = -Math.PI / 2
    below.position.y = 0.012
    car.add(take(name), below)
    return car
  })
  const train = new THREE.Group()
  train.add(railway(), ...cars)
  const drive = (seconds: number) =>
    cars.forEach((car, i) => {
      const angle = 1.95 + seconds * 0.16 - i * 0.325
      car.position.set(Math.cos(angle) * TRACK, 0.22, Math.sin(angle) * TRACK)
      car.rotation.y = -angle - Math.PI / 2
    })
  drive(0)
  return { star, trunk: take('trunk'), toys: TOYS.map(take), train, drive }
}
