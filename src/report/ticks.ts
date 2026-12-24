import type { DailyItem } from '../api/client'

const STEPS = [0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 5]

/** 실제 매출과 예측 범위가 모두 들어가는 고른 간격의 세로 눈금 */
export function dailyTicks(daily: Pick<DailyItem, 'actual' | 'low' | 'high'>[]): number[] {
  const low = Math.min(...daily.map((item) => Math.min(item.actual, item.low)))
  const high = Math.max(...daily.map((item) => Math.max(item.actual, item.high)))
  const step = STEPS.find((size) => (high - low) / size <= 4) ?? 10
  const from = Math.floor(low / step)
  const to = Math.max(Math.ceil(high / step), from + 1)
  return Array.from({ length: to - from + 1 }, (_, i) => Number(((from + i) * step).toFixed(2)))
}
