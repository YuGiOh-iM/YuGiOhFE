import { Link, useLocation } from 'react-router'
import type { FestivalItem } from '../api/client'
import { BudgetCell, LiftCell, liftRange } from '../budget/cells'
import { StatusBadge, YearLabel } from '../components'
import { festivalPath } from '../FestivalTable'

/** 같은 축제의 매출 효과와 결산을 해마다 한 줄씩 놓는다. 예산 검토 목록과 같은 막대를 쓴다. */
export function YearEffects({ years, current }: { years: FestivalItem[]; current: string }) {
  // 기획하다가 연 검토서면 다른 해를 봐도 축제 기획에 머문다.
  const { state } = useLocation()
  const largest = Math.max(...years.map((item) => item.budget_mwon ?? 0))
  const range = liftRange(years)
  return (
    <>
      <p className="compare-head compare-years" aria-hidden="true">
        <span>연도</span>
        <span>축제가 없었을 때보다 매출이</span>
        <span>결산</span>
      </p>
      <ol className="compare compare-years">
        {years.map((item) => (
          <li key={item.event_id} aria-current={item.event_id === current || undefined}>
            <b>{item.event_id === current ? <YearLabel year={item.year} /> : <Link to={festivalPath(item.event_id)} state={state}><YearLabel year={item.year} /></Link>}</b>
            <LiftCell item={item} range={range} />
            <BudgetCell mwon={item.budget_mwon} largest={largest} />
            <StatusBadge status={item.status} lift={item.lift_pct} />
          </li>
        ))}
      </ol>
    </>
  )
}
