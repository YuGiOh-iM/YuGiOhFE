import type { FestivalItem } from '../api/client'
import { budget } from '../format'
import { budgetSpread, hasBudget } from './budgets'
import { DotPlot, left } from './DotPlot'
import { evenTicks, stackDots } from './dots'

/** 백만 원 */
const STEPS = [100, 200, 500, 1000, 2000, 5000, 10000]
const short = (mwon: number) => `${(mwon / 100).toFixed(1)}억`

/** 비슷한 축제가 쓴 돈을 축제마다 점으로 쌓고, 가운데 절반이 든 범위를 칠한다. */
export function BudgetDots({ items, picks, from }: { items: FestivalItem[]; picks: string[]; from?: FestivalItem }) {
  const spent = items.filter(hasBudget)
  const spread = budgetSpread(spent.map((item) => item.budget_mwon))
  if (!spread) return <p>결산이 공시된 축제가 없습니다.</p>
  const { min, max, median, middle } = spread
  const usual = middle ?? { from: min, to: max }
  const inside = (mwon: number) => mwon >= usual.from && mwon <= usual.to
  const mine = from && hasBudget(from) ? from : undefined
  // 처음에 고른 축제가 조건을 바꿔 목록에서 빠져도 자리를 보여 준다.
  const shown = mine && !spent.some((item) => item.event_id === mine.event_id) ? [...spent, mine] : spent
  const isMine = (item: FestivalItem) => item.event_id === mine?.event_id
  const { dots, at, high, rows } = stackDots(shown, (item) => item.budget_mwon, isMine)
  return (
    <figure className="dot-figure">
      <p className="dot-answer">{usual.from === usual.to ? budget(usual.from) : `${short(usual.from)} ~ ${budget(usual.to)}`}</p>
      <DotPlot
        dots={dots.map(({ item, column, row }) => ({
          id: item.event_id,
          column,
          row,
          tone: isMine(item) ? 'mine' : inside(item.budget_mwon) ? 'usual' : 'other',
          picked: picks.includes(item.event_id),
          name: `${item.name} ${item.year}`,
          value: budget(item.budget_mwon),
        }))}
        rows={rows}
        ticks={evenTicks(0, high, STEPS).map((tick) => ({ at: at(tick), label: tick === 0 ? '0' : `${tick / 100}억` }))}
      >
        {middle && <u style={{ left: left(at(middle.from)), width: left(at(middle.to) - at(middle.from)) }} />}
        <span className="dot-median" style={{ left: left(at(median)) }}>
          가운데 {short(median)}
        </span>
      </DotPlot>
      <figcaption>
        <span>
          <i data-tone="usual" />
          {middle ? `결산을 확인한 ${spent.length}회차의 가운데 절반` : `결산이 있는 축제가 ${spent.length}건뿐이라 참고만 하세요`}
        </span>
        {mine && (
          <span>
            <i data-tone="mine" />
            {mine.name} {mine.year}, {budget(mine.budget_mwon)}
            {!inside(mine.budget_mwon) && (mine.budget_mwon > usual.to ? '(범위보다 많음)' : '(범위보다 적음)')}
          </span>
        )}
      </figcaption>
    </figure>
  )
}
