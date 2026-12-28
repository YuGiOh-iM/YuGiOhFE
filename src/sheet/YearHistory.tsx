import { Link, useLocation } from 'react-router'
import type { FestivalItem } from '../api/client'
import { StatusBadge, YearLabel } from '../components'
import { festivalPath } from '../FestivalTable'
import { budget } from '../format'

/** 효과를 추정하지 않은 축제의 결산을 해마다 견준다. */
export function YearHistory({ years, current }: { years: FestivalItem[]; current: string }) {
  // 기획하다가 연 검토서면 다른 해를 봐도 축제 기획에 머문다.
  const { state } = useLocation()
  const largest = Math.max(...years.map((item) => item.budget_mwon ?? 0))
  return (
    <ol className="history">
      {years.map((item) => (
        <li key={item.event_id} aria-current={item.event_id === current || undefined}>
          <span className="history-budget">
            <span>{budget(item.budget_mwon)}</span>
            {item.budget_mwon !== null && largest > 0 && <i style={{ height: `${(item.budget_mwon / largest) * 70}%` }} />}
          </span>
          <b>{item.event_id === current ? <YearLabel year={item.year} /> : <Link to={festivalPath(item.event_id)} state={state}><YearLabel year={item.year} /></Link>}</b>
          <StatusBadge status={item.status} lift={item.lift_pct} />
        </li>
      ))}
    </ol>
  )
}
