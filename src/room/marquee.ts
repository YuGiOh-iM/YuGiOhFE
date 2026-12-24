import * as THREE from 'three'

/** 보드 하나에 두르는 전구 수. 셋씩 돌아가며 켜지므로 3의 배수여야 이음매가 없다. */
const BULBS = 66

/** 누를 수 있는 보드의 테두리에 두른 간판 전구. 불빛이 테두리를 따라 돈다. */
export function boardMarquee(width: number, height: number) {
  // 위쪽 틀은 솔가지가 덮고 있어 그 아래에 단다
  const right = width / 2 + 0.17
  const top = height / 2 - 0.1
  const bottom = -height / 2 - 0.12
  const wide = right * 2
  const tall = top - bottom
  const mesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.1, 14, 10),
    new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true }),
    BULBS,
  )
  const spot = new THREE.Matrix4()
  for (let i = 0; i < BULBS; i++) {
    let along = (i / BULBS) * 2 * (wide + tall)
    let x = -right
    let y = top
    if (along < wide) x += along
    else if ((along -= wide) < tall) [x, y] = [right, top - along]
    else if ((along -= tall) < wide) [x, y] = [right - along, bottom]
    else y = bottom + along - wide
    mesh.setMatrixAt(i, spot.makeTranslation(x, y, y === top ? 0.1 : 0.2))
  }

  const glow = new THREE.Color()
  let time = 0
  let last = 0
  let near = 0
  const paint = () => {
    for (let i = 0; i < BULBS; i++) {
      // 셋 중 하나가 켜지고, 불이 다음 전구로 부드럽게 넘어간다
      const wave = Math.max(0, Math.cos(((i - time) / 3) * Math.PI * 2)) ** 1.5
      const light = Math.min(1.3, wave * (1 + 0.3 * near) + 0.45 * near)
      // 꺼진 전구도 호박색 유리로 보인다
      mesh.setColorAt(i, glow.setRGB(0.62 + 4.4 * light, 0.27 + 2.7 * light, 0.05 + 1.05 * light))
    }
    mesh.instanceColor!.needsUpdate = true
  }
  paint()

  return {
    mesh,
    /** 불빛을 옮긴다. 마우스를 올리면 빨라진다. */
    run(seconds: number) {
      time += Math.min(0.1, seconds - last) * (1.5 + 2.5 * near)
      last = seconds
      paint()
    },
    /** 마우스를 올린 정도 (0~1) */
    light(next: number) {
      near = next
      paint()
    },
  }
}
