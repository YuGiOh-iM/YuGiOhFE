import * as THREE from 'three'
import type { Season } from './season'

/** 장식 색은 축제가 열린 계절이다. */
const SEASONS = {
  spring: { color: '#f3e6d6', metalness: 0.35, roughness: 0.2 },
  summer: { color: '#1d8fa6', metalness: 0.85, roughness: 0.16 },
  autumn: { color: '#e0a02c', metalness: 1, roughness: 0.17 },
  winter: { color: '#c3ccd6', metalness: 1, roughness: 0.2 },
} as const satisfies Record<Season, object>
export const PATTERNS = 5

function pattern(kind: number, season: Season) {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size / 2
  const pen = canvas.getContext('2d')!
  pen.fillStyle = SEASONS[season].color
  pen.fillRect(0, 0, size, size / 2)
  pen.fillStyle = pen.strokeStyle = season === 'spring' ? '#b3202c' : '#fff3dc'
  if (kind === 1) {
    for (const y of [92, 108, 148, 164]) pen.fillRect(0, y, size, 5)
  } else if (kind === 2) {
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 16; i++) {
        pen.beginPath()
        pen.arc((i + (row % 2) / 2) * 32 + 8, 98 + row * 30, 5.5, 0, 7)
        pen.fill()
      }
  } else if (kind === 3) {
    pen.lineWidth = 6
    for (const y of [104, 134]) {
      pen.beginPath()
      for (let i = 0; i <= 32; i++) pen.lineTo(i * 16, y + (i % 2 ? 18 : 0))
      pen.stroke()
    }
  } else if (kind === 4) {
    pen.lineWidth = 4
    for (let i = 0; i < 8; i++)
      for (let arm = 0; arm < 3; arm++) {
        const x = Math.cos((arm * Math.PI) / 3) * 20
        const y = Math.sin((arm * Math.PI) / 3) * 20
        pen.beginPath()
        pen.moveTo(i * 64 + 32 - x, 128 - y)
        pen.lineTo(i * 64 + 32 + x, 128 + y)
        pen.stroke()
      }
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** 계절과 무늬가 같은 장식은 재질을 나눠 쓴다. */
export function ornamentMaterials() {
  const made = new Map<string, THREE.MeshPhysicalMaterial>()
  return (season: Season, kind: number) => {
    const key = `${season}${kind}`
    let material = made.get(key)
    if (!material) {
      const { metalness, roughness } = SEASONS[season]
      material = new THREE.MeshPhysicalMaterial({
        map: pattern(kind, season),
        metalness,
        roughness,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.25,
      })
      made.set(key, material)
    }
    return material
  }
}

/** 가장자리로 갈수록 옅어지는 흰 점. 눈송이로 쓴다. */
export function lightTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const pen = canvas.getContext('2d')!
  const dot = pen.createRadialGradient(32, 32, 0, 32, 32, 31)
  dot.addColorStop(0, '#fff')
  dot.addColorStop(1, 'rgba(255,255,255,0)')
  pen.fillStyle = dot
  pen.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(canvas)
}
