import { Link } from 'react-router'
import { StatusBadge } from '../components'
import { Ornament } from '../decor/Ornament'
import { festivalPath } from '../FestivalTable'
import { budget, pct } from '../format'
import { statusLabel, whyNotJudged } from '../options'
import { PHOTOS, thumbSrc } from '../photo/photos'
import { isEstimated } from '../plan/scale'
import type { FestivalRow } from './compare'

/** 작은 변화만 있는 시에서 막대가 부풀어 보이지 않게, 축은 적어도 +30%까지 그린다. */
const LEAST = 0.3

/**
 * 축제를 결산과 매출 변화의 막대 두 개로 나란히 견준다. 막대는 줄끼리 같은 길이 기준을 쓴다.
 * 해마다의 결산과 90% 구간은 검토서에 있어 여기에는 적지 않는다.
 */
export function CompareList({ rows }: { rows: FestivalRow[] }) {
  const largest = Math.max(...rows.map(({ latest }) => latest.budget_mwon ?? 0))
  const lifts = rows.map(({ latest }) => latest).filter(isEstimated).map((item) => item.lift_pct)
  const low = Math.min(0, ...lifts)
  const span = Math.max(LEAST, ...lifts) - low
  const part = (value: number) => `${(value / span) * 100}%`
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
            <span className="compare-budget">
              <strong data-none={latest.budget_mwon === null || undefined}>{budget(latest.budget_mwon)}</strong>
              {latest.budget_mwon !== null && largest > 0 && (
                <span aria-hidden="true">
                  <i style={{ width: `${(latest.budget_mwon / largest) * 100}%` }} />
                </span>
              )}
            </span>
            {isEstimated(latest) ? (
              <span className="compare-lift" data-status={statusLabel(latest.status, latest.lift_pct)}>
                <strong>{pct(latest.lift_pct)}</strong>
                <span aria-hidden="true">
                  <s style={{ left: part(-low) }} />
                  <i style={{ left: part(Math.min(0, latest.lift_pct) - low), width: part(Math.abs(latest.lift_pct)) }} />
                </span>
              </span>
            ) : (
              <span className="compare-none">{whyNotJudged(latest.status)}</span>
            )}
            <StatusBadge status={latest.status} lift={latest.lift_pct} />
          </li>
        ))}
      </ol>
    </>
  )
}
