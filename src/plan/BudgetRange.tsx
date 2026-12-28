import type { FestivalItem } from '../api/client'
import { budget } from '../format'
import { budgetSpread, hasBudget } from './budgets'

const short = (mwon: number) => `${(mwon / 100).toFixed(1)}억`

/** 비슷한 축제들이 쓴 돈을 한 줄에 놓고, 가운데 절반이 든 범위를 칠한다. 고른 축제는 굵게 표시한다. */
export function BudgetRange({ items, picks }: { items: FestivalItem[]; picks: string[] }) {
  const spent = items.filter(hasBudget)
  const spread = budgetSpread(spent.map((item) => item.budget_mwon))
  if (!spread) return <p>결산이 공시된 축제가 없습니다.</p>
  const { min, max, median, middle } = spread
  const at = (value: number) => `${max > min ? 3 + ((value - min) / (max - min)) * 94 : 50}%`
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
      <figcaption>
        {middle
          ? `결산이 있는 ${spent.length}건 가운데 절반이 이 범위입니다. 세로선 하나가 축제 하나${picks.length ? '이고, 긴 선이 고른 축제' : ''}입니다.`
          : `결산이 있는 축제가 ${spent.length}건뿐이라 참고만 하세요.`}
      </figcaption>
    </figure>
  )
}
