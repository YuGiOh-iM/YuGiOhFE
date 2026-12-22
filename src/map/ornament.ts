import * as THREE from 'three'

/** 장식 색은 축제가 열린 계절이다. 첫 화면 아래 설명과 맞춘다. */
const SEASONS = {
  spring: { color: '#f3e6d6', metalness: 0.35, roughness: 0.2 },
  summer: { color: '#1d8fa6', metalness: 0.85, roughness: 0.16 },
  autumn: { color: '#e0a02c', metalness: 1, roughness: 0.17 },
  winter: { color: '#c3ccd6', metalness: 1, roughness: 0.2 },
} as const
type Season = keyof typeof SEASONS

export function seasonOf(date: string): Season {
  const month = Number(date.slice(5, 7))
  if (month >= 3 && month <= 5) return 'spring'
  if (month >= 6 && month <= 8) return 'summer'
  if (month >= 9 && month <= 11) return 'autumn'
  return 'winter'
}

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

/** 결산이 클수록 큰 장식. 공시가 없으면 가장 작다. */
export const ornamentSize = (budgetMwon: number | null) => 0.2 + 0.0058 * Math.sqrt(budgetMwon ?? 0)

/** 빛이 번지는 점(눈송이) 또는 네 갈래 반짝임 */
export function lightTexture(sparkle: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const pen = canvas.getContext('2d')!
  const radius = sparkle ? 20 : 62
  const dot = pen.createRadialGradient(64, 64, 0, 64, 64, radius)
  dot.addColorStop(0, '#fff')
  dot.addColorStop(1, 'rgba(255,255,255,0)')
  pen.fillStyle = dot
  pen.fillRect(0, 0, 128, 128)
  if (sparkle) {
    pen.translate(64, 64)
    for (let i = 0; i < 2; i++) {
      const ray = pen.createLinearGradient(-62, 0, 62, 0)
      ray.addColorStop(0, 'rgba(255,255,255,0)')
      ray.addColorStop(0.5, '#fff')
      ray.addColorStop(1, 'rgba(255,255,255,0)')
      pen.fillStyle = ray
      pen.beginPath()
      pen.moveTo(-62, 0)
      pen.lineTo(0, -3)
      pen.lineTo(62, 0)
      pen.lineTo(0, 3)
      pen.fill()
      pen.rotate(Math.PI / 2)
    }
  }
  return new THREE.CanvasTexture(canvas)
}
