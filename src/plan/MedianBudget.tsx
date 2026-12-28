import type { SimilarResponse } from '../api/client'
import { budget } from '../format'
import { hasBudget } from './budgets'

/** 가운데 값은 결산을 공시한 축제로만 구하므로 그 수를 함께 적는다. */
export function MedianBudget({ similar: { items, count, budget_median_mwon } }: { similar: SimilarResponse }) {
  const spent = items.filter(hasBudget).length
  if (spent === 0) return <>조건이 비슷한 축제 {count}개는 모두 결산 공시가 없습니다.</>
  return (
    <>
      조건이 비슷한 축제 {count}개 중 결산을 공시한 {spent}개의 가운데 값은 <b>{budget(budget_median_mwon)}</b>입니다.
    </>
  )
}
