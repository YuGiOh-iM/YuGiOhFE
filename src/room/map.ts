import * as THREE from 'three'

/** 시 경계. 통계청 행정구역 경계(2018)를 단순화했다. */
export type CityShape = { name: string; at: number[]; polys: number[][][] }

const SIZE = 768

/** 벽 액자에 건 경기도 지도. 고른 시를 금색으로 칠한다. */
export function wallMap(cities: CityShape[], festive: ReadonlySet<string>) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const pen = canvas.getContext('2d')!
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  let current: string | null = null

  const place = (x: number, y: number) => [SIZE / 2 + (x - 0.45) * 53, SIZE / 2 - (y + 0.3) * 53] as const
  const show = (name: string) => {
    if (name === current) return
    current = name
    pen.fillStyle = '#efdcb8'
    pen.fillRect(0, 0, SIZE, SIZE)
    pen.lineJoin = 'round'
    pen.strokeStyle = '#efdcb8'
    pen.lineWidth = 4
    for (const city of cities) {
      pen.fillStyle = city.name === name ? '#f0a92c' : festive.has(city.name) ? '#1d6b50' : '#b9c09c'
      for (const poly of city.polys) {
        pen.beginPath()
        for (const [x = 0, y = 0] of poly) pen.lineTo(...place(x, y))
        pen.closePath()
        pen.fill()
        pen.stroke()
      }
    }
    const picked = cities.find((city) => city.name === name)
    if (picked) {
      const [x, y] = place(picked.at[0] ?? 0, picked.at[1] ?? 0)
      pen.font = "800 62px 'Pretendard Variable', sans-serif"
      pen.textAlign = 'center'
      pen.lineWidth = 14
      pen.strokeText(picked.name, x, y - 34)
      pen.fillStyle = '#990018'
      pen.fillText(picked.name, x, y - 34)
      pen.beginPath()
      pen.arc(x, y, 13, 0, 7)
      pen.fill()
    }
    texture.needsUpdate = true
  }
  show('')
  const paper = new THREE.Mesh(
    new THREE.PlaneGeometry(3.05, 3.05),
    new THREE.MeshBasicMaterial({ map: texture, color: new THREE.Color(0.92, 0.8, 0.64) }),
  )
  return { paper, show }
}
