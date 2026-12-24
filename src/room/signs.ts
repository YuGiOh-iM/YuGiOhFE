import * as THREE from 'three'

/** 보드에 미리 그려 두는 제목과 그림. 앞에 서면 실제 내용으로 바뀌므로 숫자는 적지 않는다. */
const W = 2048
const H = 980
const CREAM = '#fff3dc'
const FONT = "'Pretendard Variable', sans-serif"
type Pen = CanvasRenderingContext2D

const at = (pen: Pen, x: number, y: number, turn: number, draw: () => void) => {
  pen.save()
  pen.translate(x, y)
  pen.rotate(turn)
  draw()
  pen.restore()
}
const line = (pen: Pen, ...points: [number, number][]) => {
  pen.beginPath()
  for (const [x, y] of points) pen.lineTo(x, y)
  pen.stroke()
}
const shade = (pen: Pen, blur: number, down: number, color = 'rgb(40 0 6 / 0.55)') =>
  Object.assign(pen, { shadowColor: color, shadowBlur: blur, shadowOffsetX: down * 0.4, shadowOffsetY: down })

/** 펠트 보드: 오려 붙인 글자와 핀으로 꽂은 종이 */
function budgetSign(pen: Pen) {
  pen.textBaseline = 'alphabetic'
  shade(pen, 14, 12)
  pen.fillStyle = CREAM
  pen.font = `800 232px ${FONT}`
  pen.fillText('예산 검토', 100, 400)
  shade(pen, 6, 5)
  pen.fillStyle = '#ffd98a'
  pen.font = `600 78px ${FONT}`
  pen.fillText('시별로 축제 예산과', 108, 570)
  pen.fillText('효과를 나란히 봅니다', 108, 682)

  const paper = (x: number, y: number, w: number, h: number, turn: number, color: string, draw: () => void) =>
    at(pen, x, y, turn, () => {
      shade(pen, 26, 18)
      pen.fillStyle = color
      pen.fillRect(-w / 2, 0, w, h)
      shade(pen, 0, 0, 'transparent')
      draw()
      shade(pen, 8, 9)
      const pin = pen.createRadialGradient(-6, 4, 2, 0, 10, 24)
      pin.addColorStop(0, '#fff3cf')
      pin.addColorStop(0.5, '#eab54a')
      pin.addColorStop(1, '#a86f16')
      pen.fillStyle = pin
      pen.beginPath()
      pen.arc(0, 10, 22, 0, 7)
      pen.fill()
    })
  // 축제가 없을 때(회색)와 있을 때(초록)를 견준 막대. 화면의 그래프와 색이 같다.
  paper(1440, 110, 400, 400, -0.05, '#fffdf4', () => {
    ;[
      [-150, 150, 190],
      [-10, 120, 230],
      [130, 170, 175],
    ].forEach(([x = 0, gray = 0, green = 0]) => {
      pen.fillStyle = '#b9b3a6'
      pen.fillRect(x - 28, 340 - gray, 48, gray)
      pen.fillStyle = '#1d6b50'
      pen.fillRect(x + 24, 340 - green, 48, green)
    })
    pen.fillStyle = '#5d5148'
    pen.fillRect(-190, 340, 380, 6)
  })
  paper(1828, 300, 320, 430, 0.07, '#ffe9ae', () => {
    pen.fillStyle = '#990018'
    pen.font = `800 58px ${FONT}`
    pen.textAlign = 'center'
    pen.fillText('검토서', 0, 120)
    pen.fillStyle = 'rgb(93 81 72 / 0.45)'
    for (const [i, w] of [230, 200, 230, 150].entries()) pen.fillRect(-115, 170 + i * 46, w, 14)
    pen.strokeStyle = '#990018'
    pen.lineWidth = 9
    at(pen, 78, 350, -0.25, () => {
      pen.beginPath()
      pen.arc(0, 0, 46, 0, 7)
      pen.stroke()
      line(pen, [-20, 0], [-5, 17], [22, -17])
    })
    pen.textAlign = 'left'
  })
  // 쌓아 둔 동전
  paper(1430, 600, 330, 300, 0.04, '#e9f1e4', () => {
    for (const [x, count] of [
      [-90, 3],
      [0, 5],
      [90, 4],
    ] as const)
      for (let i = 0; i < count; i++) {
        pen.fillStyle = '#eab54a'
        pen.strokeStyle = '#a86f16'
        pen.lineWidth = 5
        pen.beginPath()
        pen.ellipse(x, 245 - i * 32, 40, 17, 0, 0, 7)
        pen.fill()
        pen.stroke()
      }
  })
}

/** 칠판: 제목과 세 단계 그림 */
function planSign(pen: Pen) {
  Object.assign(pen, { fillStyle: CREAM, strokeStyle: CREAM, lineWidth: 11, lineCap: 'round', lineJoin: 'round' })
  pen.font = `800 250px ${FONT}`
  pen.fillText('축제 기획', 100, 400)
  pen.strokeStyle = '#ffd98a'
  pen.beginPath()
  pen.moveTo(110, 470)
  pen.bezierCurveTo(340, 435, 600, 500, 1010, 455)
  pen.stroke()

  // 만국기
  const flags = ['#ff9f9f', '#ffe08a', '#a9e5b8', '#a8d4ff']
  pen.strokeStyle = CREAM
  pen.beginPath()
  pen.moveTo(1290, 110)
  pen.quadraticCurveTo(1640, 330, 1980, 100)
  pen.stroke()
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.7) / 9.4
    const x = 1290 * (1 - t) ** 2 + 2 * 1640 * t * (1 - t) + 1980 * t * t
    const y = 110 * (1 - t) ** 2 + 2 * 330 * t * (1 - t) + 100 * t * t
    pen.strokeStyle = flags[i % 4]!
    pen.fillStyle = `${flags[i % 4]}66`
    pen.beginPath()
    pen.moveTo(x - 26, y)
    pen.lineTo(x + 26, y)
    pen.lineTo(x, y + 62)
    pen.closePath()
    pen.fill()
    pen.stroke()
  }

  pen.textAlign = 'center'
  const step = (x: number, name: string, color: string, draw: () => void) =>
    at(pen, x, 690, 0, () => {
      pen.strokeStyle = color
      draw()
      pen.fillStyle = CREAM
      pen.font = `700 80px ${FONT}`
      pen.fillText(name, 0, 215)
    })
  step(330, '돌아보기', '#ffe08a', () => {
    pen.strokeRect(-90, -90, 180, 170)
    line(pen, [-90, -40], [90, -40])
    line(pen, [-45, -112], [-45, -72])
    line(pen, [45, -112], [45, -72])
    line(pen, [-35, 20], [-8, 48], [42, -8])
  })
  step(1020, '비슷한 축제', '#a8d4ff', () => {
    pen.beginPath()
    pen.arc(-14, -20, 72, 0, 7)
    pen.stroke()
    line(pen, [38, 34], [96, 88])
    line(pen, [-50, 8], [-14, -58], [22, 8], [-50, 8])
  })
  step(1720, '기획 메모', '#a9e5b8', () => {
    line(pen, [-78, -100], [40, -100], [80, -58], [80, 84], [-78, 84], [-78, -100])
    for (const y of [-44, 0, 44]) line(pen, [-44, y], [44, y])
  })
  pen.strokeStyle = CREAM
  for (const x of [675, 1370]) {
    pen.beginPath()
    pen.moveTo(x - 90, 690)
    pen.quadraticCurveTo(x, 655, x + 84, 688)
    pen.stroke()
    line(pen, [x + 46, 652], [x + 88, 689], [x + 40, 720])
  }
  // 분필은 군데군데 덜 묻는다
  pen.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 52000; i++) {
    pen.globalAlpha = Math.random() * 0.65
    pen.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 4, 1 + Math.random() * 2)
  }
}

export async function boardSigns(width: number, height: number) {
  // 글꼴을 받지 못해도 기본 글꼴로 적는다
  await document.fonts
    .load(`800 232px ${FONT}`, '예산 검토시별로축제과효과를나란히봅니다서기획돌아보비슷한메모')
    .catch(() => {})
  const make = (draw: (pen: Pen) => void) => {
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    draw(canvas.getContext('2d')!)
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 8
    const color = new THREE.Color(1.25, 1.17, 1.02)
    return new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false }),
    )
  }
  return { budget: make(budgetSign), plan: make(planSign) }
}
