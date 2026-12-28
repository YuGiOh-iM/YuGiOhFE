/** 가로로 나눈 칸의 수. 점의 지름은 한 칸이다. */
export const COLUMNS = 44

/**
 * 값이 비슷한 축제를 같은 칸에 아래부터 쌓는다. 축에는 언제나 0이 들어가고, 0은 칸의 경계라 늘고 준 축제가 한 칸에 섞이지 않는다.
 * 같은 칸에서는 `front`인 축제를 아래에 모은다.
 */
export function stackDots<T>(items: T[], valueOf: (item: T) => number, front: (item: T) => boolean) {
  const sorted = items.toSorted((a, b) => valueOf(a) - valueOf(b))
  const low = Math.min(0, ...sorted.map(valueOf))
  const high = Math.max(0, ...sorted.map(valueOf))
  // 양 끝에 한 칸씩 여유를 둔다.
  const step = (high - low || 0.01) / (COLUMNS - 4)
  const zero = Math.ceil(-low / step) + 1
  const heights = new Map<number, number>()
  const place = (item: T) => {
    const column = zero + Math.floor(valueOf(item) / step)
    const row = heights.get(column) ?? 0
    heights.set(column, row + 1)
    return { item, column, row }
  }
  const first = sorted.filter(front).map(place)
  const rest = sorted.filter((item) => !front(item)).map(place)
  const dots = [...first, ...rest].sort((a, b) => valueOf(a.item) - valueOf(b.item))
  /** 값의 자리를 왼쪽에서부터의 칸 수로 바꾼다. */
  const at = (value: number) => zero + value / step
  return { dots, at, low, high, rows: Math.max(0, ...heights.values()) }
}

/** 0에서 고르게 떨어진 눈금. 다섯 개를 넘지 않게 간격을 고른다. */
export function evenTicks(low: number, high: number, steps: readonly number[]) {
  const count = (size: number) => Math.floor(high / size) - Math.ceil(low / size) + 1
  const step = steps.find((size) => count(size) <= 5) ?? steps.at(-1)!
  return Array.from({ length: count(step) }, (_, i) => (Math.ceil(low / step) + i) * step)
}
