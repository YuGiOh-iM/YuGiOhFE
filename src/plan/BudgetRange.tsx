import type { FestivalItem } from '../api/client'
import { budget } from '../format'
import { budgetSpread, hasBudget } from './budgets'

const short = (mwon: number) => `${(mwon / 100).toFixed(1)}억`

/** 비슷한 축제들이 쓴 돈을 한 줄에 놓고, 가운데 절반이 든 범위를 칠한다. 고른 축제는 굵게 표시한다. */
export function BudgetRange({ items, picks, from }: { items: FestivalItem[]; picks: string[]; from?: FestivalItem }) {
  const spent = items.filter(hasBudget)
  const spread = budgetSpread(spent.map((item) => item.budget_mwon))
  if (!spread) return <p>결산이 공시된 축제가 없습니다.</p>
  const { min, max, median, middle } = spread
  const mine = from && hasBudget(from) ? from.budget_mwon : null
  // 처음에 고른 축제가 조건을 바꿔 목록에서 빠져도 자리를 보여 준다.
  const low = Math.min(min, mine ?? min)
  const high = Math.max(max, mine ?? max)
  const at = (value: number) => `${high > low ? 3 + ((value - low) / (high - low)) * 94 : 50}%`
  const usual = middle ?? { from: min, to: max }
  return (
    <figure className="budget-range">
      <p className="budget-usual">{usual.from === usual.to ? budget(usual.from) : `${short(usual.from)} ~ ${budget(usual.to)}`}</p>
      <div className="budget-line" aria-hidden="true">
        {middle && <i style={{ left: at(middle.from), right: `calc(100% - ${at(middle.to)})` }} />}
        {spent.map((item) => (
          <s key={item.event_id} data-picked={picks.includes(item.event_id) || undefined} style={{ left: at(item.budget_mwon) }} />
        ))}
        <b style={{ left: at(median) }} />
        {mine !== null && <u style={{ left: at(mine) }} />}
      </div>
      <p className="budget-ends">
        <span>
          가장 적은 축제 <b>{short(min)}</b>
        </span>
        <span>
          가운데 값 <b>{short(median)}</b>
        </span>
        <span>
          가장 큰 축제 <b>{short(max)}</b>
        </span>
      </p>
      {mine !== null && middle && (
        <p className="budget-mine">
          <i aria-hidden="true" />
          {from!.name} {from!.year}의 결산은 {budget(mine)}으로, 이 범위{mine > middle.to ? '보다 큽니다' : mine < middle.from ? '보다 작습니다' : ' 안에 있습니다'}.
        </p>
      )}
      <figcaption>
        {middle
          ? `결산이 있는 ${spent.length}건 가운데 절반이 이 범위입니다. 세로선 하나가 축제 하나${picks.length ? '이고, 긴 선이 고른 축제' : ''}입니다.`
          : `결산이 있는 축제가 ${spent.length}건뿐이라 참고만 하세요.`}
      </figcaption>
    </figure>
  )
}
