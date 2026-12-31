import type { FestivalItem } from '../api/client'

export type Estimated = FestivalItem & { lift_pct: number; lift_low: number; lift_high: number }

/** API의 순증률 범위와 같은 기준으로, 판정한 축제만 그린다. */
export const isEstimated = (item: FestivalItem): item is Estimated =>
  (item.status === '공개' || item.status === '효과 불분명') &&
  item.lift_pct !== null &&
  item.lift_low !== null &&
  item.lift_high !== null

/** 작은 변화만 있을 때 막대가 부풀어 보이지 않게, 축은 적어도 +30%까지 그린다. */
const LEAST = 0.3

export type LiftRange = { low: number; span: number }

/** 여러 막대가 함께 쓰는 길이 기준. 0%는 언제나 들어간다. */
export function rangeOf(lifts: number[]): LiftRange {
  const low = Math.min(0, ...lifts)
  return { low, span: Math.max(LEAST, ...lifts) - low }
}

/** 판정한 축제의 매출 막대가 함께 쓰는 길이 기준 */
export const liftRange = (items: FestivalItem[]) => rangeOf(items.filter(isEstimated).map((item) => item.lift_pct))

/** 추정한 축제를 판정마다 센 문장. 범위만 보고 효과가 크다고 읽지 않게 함께 쓴다. */
export function tally(items: FestivalItem[]) {
  const estimated = items.filter(isEstimated)
  const confirmed = estimated.filter((item) => item.status === '공개')
  const down = confirmed.filter((item) => item.lift_pct < 0).length
  return `매출 증가 ${confirmed.length - down}, 매출 감소 ${down}, 판단 보류 ${estimated.length - confirmed.length}`
}
