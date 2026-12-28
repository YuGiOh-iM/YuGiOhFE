import type { FestivalItem } from '../api/client'
import { YearLabel } from '../components'
import { budget } from '../format'
import { budgetSpread, hasBudget } from './budgets'
import { BUDGET_STEPS, intoSteps } from './groups'
import { StepBars } from './StepBars'

const short = (mwon: number) => `${(mwon / 100).toFixed(1)}억`

/** 비슷한 축제가 쓴 돈. 가운데 절반이 든 범위를 말하고, 금액대마다 축제가 몇 개인지 막대로 견준다. */
export function BudgetSteps({ items, from }: { items: FestivalItem[]; from?: FestivalItem }) {
  const spent = items.filter(hasBudget)
  const spread = budgetSpread(spent.map((item) => item.budget_mwon))
  if (!spread) return <p>결산이 공시된 축제가 없습니다.</p>
  const usual = spread.middle ?? { from: spread.min, to: spread.max }
  // 처음에 고른 축제는 조건을 바꿔 목록에서 빠져도 견줄 수 있게 적는다.
  const mine = from && hasBudget(from) ? from : undefined
  return (
    <>
      <p className="step-answer">{usual.from === usual.to ? budget(usual.from) : `${short(usual.from)}~${budget(usual.to)}`}</p>
      <p className="step-about">
        축제 {spent.length}개 중 가운데 절반이 쓴 돈입니다. 가운데 값은 {budget(spread.median)}입니다.
      </p>
      <StepBars
        caption="막대가 길수록 그만큼 쓴 축제가 많습니다."
        rows={intoSteps(BUDGET_STEPS, spent, (item) => item.budget_mwon).map(({ label, items: found }) => ({
          label,
          parts: [{ tone: 'budget', count: found.length }],
        }))}
      />
      {mine && (
        <p className="step-mine">
          기준으로 고른 {mine.name} <YearLabel year={mine.year} /> 결산&nbsp;<b>{budget(mine.budget_mwon)}</b>
        </p>
      )}
    </>
  )
}
