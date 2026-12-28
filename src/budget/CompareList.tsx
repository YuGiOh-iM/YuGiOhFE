import { Link } from 'react-router'
import { StatusBadge } from '../components'
import { Ornament } from '../decor/Ornament'
import { festivalPath } from '../FestivalTable'
import { PHOTOS, thumbSrc } from '../photo/photos'
import { BudgetCell, LiftCell, liftRange } from './cells'
import type { FestivalRow } from './compare'

/**
 * 축제를 결산과 매출 변화의 막대 두 개로 나란히 견준다. 막대는 줄끼리 같은 길이 기준을 쓴다.
 * 해마다의 결산과 90% 구간은 검토서에 있어 여기에는 적지 않는다.
 */
export function CompareList({ rows }: { rows: FestivalRow[] }) {
  const largest = Math.max(...rows.map(({ latest }) => latest.budget_mwon ?? 0))
  const range = liftRange(rows.map(({ latest }) => latest))
  return (
    <>
      <p className="compare-head" aria-hidden="true">
        <span>축제</span>
        <span>최근 결산</span>
        <span>축제가 없었을 때보다 매출이</span>
      </p>
      <ol className="compare">
        {rows.map(({ name, city, latest }) => (
          <li key={latest.event_id}>
            <span className="compare-name">
              <span className="compare-photo">
                {PHOTOS[name] ? <img src={thumbSrc(PHOTOS[name])} alt="" loading="lazy" /> : <Ornament date={latest.start} />}
              </span>
              <span>
                <Link to={festivalPath(latest.event_id)}>{name}</Link>
                <small>
                  {city}시, {latest.year}년
                </small>
              </span>
            </span>
            <BudgetCell mwon={latest.budget_mwon} largest={largest} />
            <LiftCell item={latest} range={range} />
            <StatusBadge status={latest.status} lift={latest.lift_pct} />
          </li>
        ))}
      </ol>
    </>
  )
}
