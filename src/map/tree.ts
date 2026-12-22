import * as THREE from 'three'
import type { Random } from './random'

/** 트리는 큰 단위로 만들고, 지도에 세울 때 줄인다. */
export const TREE_HEIGHT = 5.6
export const TREE_BASE = 0.55
export const TREE_RADIUS = 2.05

/** 높이 비율 t(0 아래, 1 꼭대기)에서 가지가 뻗는 길이 */
export const branchRadius = (t: number) => TREE_RADIUS * (1 - t) ** 0.9 + 0.05

// ---- 바람 ----
// 줄기에서 멀수록 크게 흔들린다. 가지는 셰이더로, 장식과 전구는 같은 식을 blow()로 움직인다.

export const wind = { value: 0 }

const WIND_SHADER = `
uniform float wind;
vec3 blow(vec3 p) {
  float r = length(p.xz), gust = .65 + .35 * sin(wind * .37 + p.y * .4);
  float a = sin(wind * 1.05 + p.x * .9 + p.y * .7) * gust, b = sin(wind * .83 + p.z * 1.1 + p.y * .5 + 1.7) * gust;
  float f = sin(wind * 3.1 + p.x * 7. + p.z * 9. + p.y * 5.) * .007;
  return p + vec3(a * .034 * r + f, (a + b) * .016 * r + f, b * .03 * r - f);
}`

export function blow(p: THREE.Vector3, out: THREE.Vector3) {
  const time = wind.value
  const r = Math.hypot(p.x, p.z)
  const gust = 0.65 + 0.35 * Math.sin(time * 0.37 + p.y * 0.4)
  const a = Math.sin(time * 1.05 + p.x * 0.9 + p.y * 0.7) * gust
  const b = Math.sin(time * 0.83 + p.z * 1.1 + p.y * 0.5 + 1.7) * gust
  return out.set(p.x + a * 0.034 * r, p.y + (a + b) * 0.016 * r, p.z + b * 0.03 * r)
}

export function needleMaterial() {
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.7,
    envMapIntensity: 0.45,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>${WIND_SHADER}`)
      .replace(
        '#include <project_vertex>',
        `vec4 mvPosition = modelViewMatrix * vec4(blow((instanceMatrix * vec4(transformed, 1.)).xyz), 1.);
         gl_Position = projectionMatrix * mvPosition;`,
      )
  }
  return material
}

// ---- 모양 ----

/** 줄기를 둘러싼 바늘잎으로 된 잔가지 하나 */
function twigGeometry() {
  const NEEDLES = 26
  const dark = new THREE.Color('#0a3a26')
  const tip = new THREE.Color('#3f8a58')
  const color = new THREE.Color()
  const axis = new THREE.Vector3(0, 0, 1)
  const positions: number[] = []
  const normals: number[] = []
  const colors: number[] = []
  for (let i = 0; i < NEEDLES; i++) {
    const along = i / NEEDLES
    const angle = i * 2.39996
    const length = 0.3 * (1 - along * 0.45)
    const direction = new THREE.Vector3(Math.cos(angle) * 0.82, Math.sin(angle) * 0.82, 0.62).normalize()
    const width = new THREE.Vector3().crossVectors(direction, axis).normalize().multiplyScalar(0.02)
    const root = new THREE.Vector3(0, 0, along * 0.6)
    const middle = root.clone().addScaledVector(direction, length * 0.45)
    const end = root.clone().addScaledVector(direction, length)
    const left = middle.clone().add(width)
    const right = middle.clone().sub(width)
    for (const [vertex, shade] of [
      [root, 0], [left, 0.4], [end, 1],
      [root, 0], [end, 1], [right, 0.4],
    ] as const) {
      positions.push(vertex.x, vertex.y, vertex.z)
      normals.push(direction.x, direction.y, direction.z)
      color.lerpColors(dark, tip, shade)
      colors.push(color.r, color.g, color.b)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  return geometry
}

/** 잔가지를 층층이 배치한 트리 모양. 한 번만 계산해 시마다 나눠 쓴다. */
export function treeShape(random: Random) {
  const LAYERS = 13
  const twigs: { matrix: THREE.Matrix4; tint: THREE.Color }[] = []
  const placer = new THREE.Object3D()
  const target = new THREE.Vector3()
  const twig = (from: THREE.Vector3, direction: THREE.Vector3, size: number, light: number) => {
    placer.position.copy(from)
    placer.lookAt(target.copy(from).add(direction))
    placer.rotateZ(random(0, 6.28))
    placer.scale.setScalar(size)
    placer.updateMatrix()
    const tint = new THREE.Color().setHSL(random(0.36, 0.42), random(0.12, 0.3), light).multiplyScalar(1.35)
    twigs.push({ matrix: placer.matrix.clone(), tint })
  }
  for (let layer = 0; layer < LAYERS; layer++) {
    const t = layer / (LAYERS - 1)
    const branches = Math.round(5 + 9 * (1 - t))
    for (let branch = 0; branch < branches; branch++) {
      const angle = ((branch + random(-0.3, 0.3)) / branches) * Math.PI * 2 + layer * 0.9
      const length = branchRadius(t) * random(0.88, 1.08)
      const y = TREE_BASE + TREE_HEIGHT * t + random(-0.1, 0.1)
      const droop = random(0.13, 0.3)
      const at = (s: number) =>
        new THREE.Vector3(
          Math.cos(angle) * length * s,
          y - droop * length * Math.sin(s * 2.1) + 0.1 * s * s,
          Math.sin(angle) * length * s,
        )
      const side = new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle))
      const steps = Math.max(2, Math.round(length / 0.36))
      for (let step = 1; step <= steps; step++) {
        const f = step / steps
        if (f < 0.3) continue // 줄기 가까이는 보이지 않는다
        const from = at(f - 0.5 / steps)
        const forward = at(f).sub(from).normalize()
        const size = random(0.85, 1.1) * (t > 0.85 ? 0.7 : 1)
        const light = 0.32 + 0.55 * f * f
        twig(from, forward, size, light)
        for (const way of [-1, 1]) {
          const spread = forward.clone().addScaledVector(side, way * random(0.7, 1.1))
          twig(from, spread.setY(forward.y + random(-0.18, 0.12)), size, light * 0.95)
        }
      }
    }
  }
  return { geometry: twigGeometry(), twigs }
}

export function starGeometry() {
  const shape = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.27 : 0.62
    const angle = (i * Math.PI) / 5 + Math.PI / 2
    shape[i ? 'lineTo' : 'moveTo'](Math.cos(angle) * r, Math.sin(angle) * r)
  }
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.15,
    bevelSize: 0.17,
    bevelOffset: -0.17,
    bevelSegments: 1,
  }).center()
}
