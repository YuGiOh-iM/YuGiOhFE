import { Link } from 'react-router'
import type { FestivalItem } from '../api/client'
import { StatusBadge } from '../components'
import { festivalPath } from '../FestivalTable'
import { budget, interval, pct } from '../format'
import { isEstimated, liftScale } from './scale'

/** 비슷한 축제를 최근 순서로 놓고, 순증률 추정과 90% 구간을 한 축에서 견준다. 순위를 매기지 않는다. */
export function SimilarList({ items }: { items: FestivalItem[] }) {
  const recent = items.toSorted((a, b) => b.start.localeCompare(a.start))
  const estimated = recent.filter(isEstimated)
  const position = liftScale(estimated)
  return (
    <>
      {estimated.length > 0 && (
        <p className="note">점은 순증률 추정, 가로선은 90% 구간입니다. 가로선이 세로선(0%)에 걸치면 효과가 분명하지 않습니다. 11일 이상 열린 축제는 뺐습니다.</p>
      )}
      <ol className="similar">
        {recent.map((item) => (
          <li key={item.event_id}>
            <span className="similar-name">
              <Link to={festivalPath(item.event_id)}>
                {item.name} {item.year}
              </Link>
              <small>
                {item.city}시 {item.main_dong_name ?? '(동 모름)'}, {item.days}일
              </small>
            </span>
            <span className="similar-budget">
              <small>결산</small> {budget(item.budget_mwon)}
            </span>
            {isEstimated(item) ? (
              <>
                <span className="lift-plot" data-status={item.status} aria-hidden="true">
                  <s style={{ left: `${position(0)}%` }} />
                  <i style={{ left: `${position(item.lift_low)}%`, right: `${100 - position(item.lift_high)}%` }} />
                  <b style={{ left: `${position(item.lift_pct)}%` }} />
                </span>
                <span className="similar-lift">
                  <strong>{pct(item.lift_pct)}</strong>
                  <small>{interval(item.lift_low, item.lift_high)}</small>
                </span>
              </>
            ) : (
              <span className="similar-none">{item.status_reason ?? '순증률 추정이 없습니다.'}</span>
            )}
            <StatusBadge status={item.status} />
          </li>
        ))}
      </ol>
    </>
  )
}
