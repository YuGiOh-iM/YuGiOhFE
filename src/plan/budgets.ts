import type { FestivalItem } from '../api/client'

/** 이보다 사례가 적으면 개별 회차의 값을 먼저 보여 준다. */
export const MIN_DISTRIBUTION_CASES = 5

export type Spent = FestivalItem & { budget_mwon: number }
export const hasBudget = (item: FestivalItem): item is Spent => item.budget_mwon !== null

/** 작은 순서로 놓았을 때 비율 위치의 값. 두 값 사이면 그 사이를 나눈다. */
function quantile(sorted: number[], ratio: number) {
  const at = (sorted.length - 1) * ratio
  const low = sorted[Math.floor(at)]!
  return low + (sorted[Math.ceil(at)]! - low) * (at % 1)
}

/** 결산의 가장 적은 값과 큰 값, 가운데 값, 가운데 절반이 든 범위 */
export function budgetSpread(values: number[]) {
  const sorted = values.toSorted((a, b) => a - b)
  if (sorted.length === 0) return null
  const middle = sorted.length >= MIN_DISTRIBUTION_CASES ? { from: quantile(sorted, 0.25), to: quantile(sorted, 0.75) } : null
  return { min: sorted[0]!, max: sorted.at(-1)!, median: quantile(sorted, 0.5), middle }
}
