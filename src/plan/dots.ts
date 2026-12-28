import type { Estimated } from './scale'

/** 가로로 나눈 칸의 수. 점의 지름은 한 칸이다. */
export const COLUMNS = 56

/** 매출이 달라진 비율이 비슷한 축제를 같은 칸에 아래부터 쌓는다. 0은 언제나 칸의 경계라 늘고 준 축제가 한 칸에 섞이지 않는다. */
export function stackDots<T extends Pick<Estimated, 'lift_pct' | 'status'>>(items: T[]) {
  const sorted = items.toSorted((a, b) => a.lift_pct - b.lift_pct)
  const low = Math.min(0, sorted[0]?.lift_pct ?? 0)
  const high = Math.max(0, sorted.at(-1)?.lift_pct ?? 0)
  // 양 끝에 한 칸씩 여유를 둔다.
  const step = (high - low || 0.01) / (COLUMNS - 4)
  const zero = Math.ceil(-low / step) + 1
  const heights = new Map<number, number>()
  const place = (item: T) => {
    const column = zero + Math.floor(item.lift_pct / step)
    const row = heights.get(column) ?? 0
    heights.set(column, row + 1)
    return { item, column, row }
  }
  // 같은 칸에서는 판정이 분명한 축제를 아래에 모은다.
  const clear = sorted.filter((item) => item.status === '공개').map(place)
  const unclear = sorted.filter((item) => item.status !== '공개').map(place)
  const dots = [...clear, ...unclear].sort((a, b) => a.item.lift_pct - b.item.lift_pct)
  return { dots, zero, rows: Math.max(4, ...heights.values()) }
}
