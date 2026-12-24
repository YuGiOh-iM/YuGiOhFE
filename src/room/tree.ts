import * as THREE from 'three'
import type { Random } from './random'

/** 트리의 크기. 방과 가구(art/blender)도 같은 단위로 만든다. */
export const TREE_HEIGHT = 5.6
export const TREE_BASE = 0.75
export const TREE_RADIUS = 2.75
/** 가지가 층을 이루는 수 */
const TIERS = 9

/** 높이 비율 t(0 아래, 1 꼭대기)에서 가지가 뻗는 길이 */
export const branchRadius = (t: number) => TREE_RADIUS * (1 - t) ** 0.88 + 0.08

// ---- 바람 ----
// 줄기에서 멀수록 크게 흔들린다. 가지는 셰이더로, 장식과 전구는 같은 식을 blow()로 움직인다.

export const wind = { value: 0 }

const WIND_SHADER = `
uniform float wind;
vec3 blow(vec3 p) {
  float r = length(p.xz), gust = .65 + .35 * sin(wind * .37 + p.y * .4);
  float a = sin(wind * 1.05 + p.x * .9 + p.y * .7) * gust, b = sin(wind * .83 + p.z * 1.1 + p.y * .5 + 1.7) * gust;
  float f = sin(wind * 3.1 + p.x * 7. + p.z * 9. + p.y * 5.) * .006;
  return p + vec3(a * .03 * r + f, (a + b) * .014 * r + f, b * .026 * r - f);
}`

export function blow(p: THREE.Vector3, out: THREE.Vector3) {
  const time = wind.value
  const r = Math.hypot(p.x, p.z)
  const gust = 0.65 + 0.35 * Math.sin(time * 0.37 + p.y * 0.4)
  const a = Math.sin(time * 1.05 + p.x * 0.9 + p.y * 0.7) * gust
  const b = Math.sin(time * 0.83 + p.z * 1.1 + p.y * 0.5 + 1.7) * gust
  return out.set(p.x + a * 0.03 * r, p.y + (a + b) * 0.014 * r, p.z + b * 0.026 * r)
}

/** 바늘잎마다가 아니라 트리의 둥근 겉면을 따라 빛을 받게 해, 봉제 인형처럼 폭신해 보이게 한다. */
function needleMaterial() {
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.85,
    envMapIntensity: 0.7,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>${WIND_SHADER}`)
      .replace(
        '#include <defaultnormal_vertex>',
        `vec3 at = (instanceMatrix * vec4(position, 1.)).xyz;
         vec3 round = normalize(vec3(at.x, .55 * length(at.xz) + .1, at.z));
         vec3 blade = normalize(mat3(instanceMatrix) * objectNormal);
         vec3 transformedNormal = normalMatrix * normalize(mix(blade, round, .62));`,
      )
      .replace(
        '#include <project_vertex>',
        `vec4 mvPosition = modelViewMatrix * vec4(blow((instanceMatrix * vec4(transformed, 1.)).xyz), 1.);
         gl_Position = projectionMatrix * mvPosition;`,
      )
    // 잎의 뒷면도 앞면과 같은 쪽에서 빛을 받는다
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;',
    )
  }
  return material
}

// ---- 모양 ----

/** 통통한 바늘잎이 앞쪽으로 누운 잔가지 하나. 길이는 약 0.75다. */
function twigGeometry() {
  const NEEDLES = 42
  const dark = new THREE.Color('#0c3a22')
  const tip = new THREE.Color('#5da054')
  const color = new THREE.Color()
  const axis = new THREE.Vector3(0, 0, 1)
  const positions: number[] = []
  const normals: number[] = []
  const colors: number[] = []
  for (let i = 0; i < NEEDLES; i++) {
    const along = i / (NEEDLES - 1)
    const angle = i * 2.39996
    const length = 0.25 * (1 - along * 0.35)
    const lean = 0.55 + along * 0.75
    const direction = new THREE.Vector3(Math.cos(angle), Math.sin(angle), lean).normalize()
    const width = new THREE.Vector3().crossVectors(direction, axis).normalize().multiplyScalar(0.017)
    const root = new THREE.Vector3(0, 0, along * 0.56)
    const at = (s: number, side: number) =>
      root.clone().addScaledVector(direction, length * s).addScaledVector(width, side)
    // 뿌리, 허리, 어깨, 끝을 잇는 면 넷
    const [a, b, c, d, e] = [at(0, 0), at(0.4, 1), at(0.4, -1), at(0.82, 0.8), at(0.82, -0.8)]
    const end = at(1, 0)
    for (const [vertex, shade] of [
      [a, 0], [b, 0.4], [c, 0.4],
      [b, 0.4], [d, 0.85], [c, 0.4],
      [c, 0.4], [d, 0.85], [e, 0.85],
      [d, 0.85], [end, 1], [e, 0.85],
    ] as const) {
      positions.push(vertex.x, vertex.y, vertex.z)
      normals.push(direction.x, direction.y, direction.z)
      color.lerpColors(dark, tip, shade * (0.75 + along * 0.25))
      colors.push(color.r, color.g, color.b)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  return geometry
}

/** 처진 가지를 층층이 겹친 전나무 */
export function firTree(random: Random) {
  const twigs: { matrix: THREE.Matrix4; tint: THREE.Color }[] = []
  const placer = new THREE.Object3D()
  const target = new THREE.Vector3()
  const twig = (from: THREE.Vector3, direction: THREE.Vector3, size: number, light: number) => {
    placer.position.copy(from)
    placer.lookAt(target.copy(from).add(direction))
    placer.rotateZ(random(0, 6.28))
    placer.scale.setScalar(size)
    placer.updateMatrix()
    // 안쪽은 어둡고 푸르게, 끝은 밝고 노랗게
    const tint = new THREE.Color(light * random(0.82, 1.0), light * random(0.94, 1.06), light * random(0.85, 1.05))
    twigs.push({ matrix: placer.matrix.clone(), tint })
  }
  for (let tier = 0; tier < TIERS; tier++) {
    const t = tier / TIERS
    const reach = branchRadius(t)
    const y = TREE_BASE + TREE_HEIGHT * t
    const branches = Math.round(9 + 15 * (1 - t))
    for (let branch = 0; branch < branches; branch++) {
      const angle = ((branch + random(-0.25, 0.25)) / branches) * Math.PI * 2 + tier * 0.7
      const length = reach * random(0.93, 1.07)
      const high = y + random(-0.06, 0.1)
      // 줄기에서 위로 솟았다가 끝에서 처진다
      const at = (s: number) =>
        new THREE.Vector3(
          Math.cos(angle) * length * s,
          high + (TREE_HEIGHT / TIERS) * 1.35 * (1 - s ** 1.6) - 0.05 * length * s,
          Math.sin(angle) * length * s,
        )
      const side = new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle))
      const steps = Math.max(3, Math.round(length / 0.3))
      for (let step = 1; step <= steps; step++) {
        const f = step / steps
        if (f < 0.42) continue // 줄기 가까이는 보이지 않는다
        const from = at(f - 0.75 / steps)
        const forward = at(f).sub(from).normalize()
        const size = random(0.88, 1.08) * (0.62 + 0.38 * Math.min(1, reach / 1.4))
        const light = 0.3 + 0.95 * f * f
        twig(from, forward, size, light)
        for (const way of [-1, 1]) {
          const spread = forward.clone().addScaledVector(side, way * random(0.65, 1))
          twig(from, spread.setY(spread.y + random(-0.15, 0.2)), size * 0.94, light * 0.95)
        }
      }
    }
  }
  // 꼭대기의 곧은 순
  for (let i = 0; i < 9; i++) {
    const from = new THREE.Vector3(0, TREE_BASE + TREE_HEIGHT * (0.9 + i * 0.008), 0)
    twig(from, new THREE.Vector3(Math.cos(i * 2.4) * 0.5, 0.9, Math.sin(i * 2.4) * 0.5), 0.62, 1)
  }

  const branches = new THREE.InstancedMesh(twigGeometry(), needleMaterial(), twigs.length)
  twigs.forEach(({ matrix, tint }, i) => {
    branches.setMatrixAt(i, matrix)
    branches.setColorAt(i, tint)
  })
  branches.castShadow = branches.receiveShadow = true
  // 가지 사이로 건너편이 비치지 않게 속을 채운다
  const core = new THREE.Mesh(
    new THREE.ConeGeometry(TREE_RADIUS * 0.74, TREE_HEIGHT * 0.98, 28),
    new THREE.MeshStandardMaterial({ color: '#0a2a18', roughness: 1, envMapIntensity: 0.2 }),
  )
  core.position.y = TREE_BASE + TREE_HEIGHT * 0.5
  return [branches, core]
}
