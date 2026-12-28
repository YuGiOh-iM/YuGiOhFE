import { Link, useLocation } from 'react-router'
import type { FestivalItem } from '../api/client'
import { StatusBadge } from '../components'
import { festivalPath } from '../FestivalTable'
import { budget, interval, pct } from '../format'

/** 같은 축제의 예산과 순증 추정을 해마다 위아래로 맞춰 놓는다. 단위가 달라 한 축에 겹치지 않는다. */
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
          <b>{item.event_id === current ? item.year : <Link to={festivalPath(item.event_id)} state={state}>{item.year}</Link>}</b>
          <StatusBadge status={item.status} lift={item.lift_pct} />
          {item.lift_pct !== null && item.lift_low !== null && item.lift_high !== null && (
            <span className="history-lift">
              <strong>{pct(item.lift_pct)}</strong>
              <small>{interval(item.lift_low, item.lift_high)}</small>
            </span>
          )}
        </li>
      ))}
    </ol>
  )
}
