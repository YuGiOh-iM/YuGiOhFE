import type { FestivalItem } from '../api/client'

export type Estimated = FestivalItem & { lift_pct: number; lift_low: number; lift_high: number }

/** API의 순증률 범위와 같은 기준으로, 판정한 축제만 그린다. */
export const isEstimated = (item: FestivalItem): item is Estimated =>
  (item.status === '공개' || item.status === '효과 불분명') &&
  item.lift_pct !== null &&
  item.lift_low !== null &&
  item.lift_high !== null

export type Lift = Pick<Estimated, 'lift_pct' | 'lift_low' | 'lift_high'>

/** 구간 하나가 나머지보다 이만큼 길면 축에서 자른다. */
const FAR = 1.5
/** 이보다 적은 수를 견줄 때는 자르지 않는다. */
const ENOUGH = 5

/** 한 축제의 구간이 유난히 길면 나머지가 짧아 보인다. 그 구간의 끝만 자르고, 추정값(점)은 언제나 축에 남긴다. */
function limits(items: Lift[]) {
  const reach = (ends: number[], points: number[]) => {
    const [longest = 0, next = 0] = ends.toSorted((a, b) => b - a)
    const kept = Math.max(0, next, ...points)
    return items.length >= ENOUGH && longest > kept * FAR ? kept : Math.max(0, longest)
  }
  return {
    low: -reach(items.map((item) => -item.lift_low), items.map((item) => -item.lift_pct)),
    high: reach(items.map((item) => item.lift_high), items.map((item) => item.lift_pct)),
  }
}

/** 축 밖으로 이어지는 구간이 왼쪽과 오른쪽에 있는지 */
export function cutEnds(items: Lift[]) {
  const { low, high } = limits(items)
  return { low: items.some((item) => item.lift_low < low), high: items.some((item) => item.lift_high > high) }
}

/** 0과 추정값이 모두 들어가는 공통 축. 값을 왼쪽에서부터의 위치(%)로 바꾼다. 축 밖의 값은 0보다 작거나 100보다 크다. */
export function liftScale(items: Lift[]) {
  const { low, high } = limits(items)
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
