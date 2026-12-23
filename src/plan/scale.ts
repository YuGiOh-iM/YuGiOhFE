import type { FestivalItem } from '../api/client'

export type Estimated = FestivalItem & { lift_pct: number; lift_low: number; lift_high: number }

/** API의 순증률 범위와 같은 기준으로, 판정한 축제만 그린다. */
export const isEstimated = (item: FestivalItem): item is Estimated =>
  (item.status === '공개' || item.status === '효과 불분명') &&
  item.lift_pct !== null &&
  item.lift_low !== null &&
  item.lift_high !== null

/** 모든 구간과 0이 들어가는 공통 축. 값을 왼쪽에서부터의 위치(%)로 바꾼다. */
export function liftScale(items: { lift_low: number; lift_high: number }[]) {
  const low = Math.min(0, ...items.map((item) => item.lift_low))
  const high = Math.max(0, ...items.map((item) => item.lift_high))
  const pad = (high - low) * 0.04 || 0.01
  const position = (value: number) => ((value - low + pad) / (high - low + pad * 2)) * 100
  return position
}

/** 추정한 축제를 판정마다 센 문장. 범위만 보고 효과가 크다고 읽지 않게 함께 쓴다. */
export function tally(items: FestivalItem[]) {
  const estimated = items.filter(isEstimated)
  const confirmed = estimated.filter((item) => item.status === '공개')
  const down = confirmed.filter((item) => item.lift_pct < 0).length
  return `증가 ${confirmed.length - down}, 감소 ${down}, 불분명 ${estimated.length - confirmed.length}`
}
