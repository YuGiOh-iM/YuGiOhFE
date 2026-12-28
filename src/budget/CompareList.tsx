import { Link } from 'react-router'
import { StatusBadge } from '../components'
import { Ornament } from '../decor/Ornament'
import { festivalPath } from '../FestivalTable'
import { budget, budgetChange, interval, pct } from '../format'
import { PHOTOS, thumbSrc } from '../photo/photos'
import { LiftPlot } from '../plan/LiftPlot'
import { isEstimated, liftScale } from '../plan/scale'
import type { FestivalRow } from './compare'

/** 한 시의 축제를 결산, 연도별 변화, 효과로 나란히 견준다. 효과는 모두 같은 축에 그린다. */
export function CompareList({ rows }: { rows: FestivalRow[] }) {
  const position = liftScale(rows.map((row) => row.latest).filter(isEstimated))
  return (
    <>
      <p className="compare-head" aria-hidden="true">
        <span>축제와 최근 해</span>
        <span>결산</span>
        <span>해마다의 결산</span>
        <span>축제가 없었을 때보다 매출이</span>
        <span>판정</span>
      </p>
      <ol className="compare">
        {rows.map(({ name, city, years, latest, change: diff }) => (
          <li key={latest.event_id}>
            <span className="compare-name">
              <span className="compare-photo">
                {PHOTOS[name] ? <img src={thumbSrc(PHOTOS[name])} alt="" loading="lazy" /> : <Ornament date={latest.start} />}
              </span>
              <span>
                <Link to={festivalPath(latest.event_id)}>{name}</Link>
                <small>
                  {city}시, {latest.year}년 {latest.days}일
                </small>
              </span>
            </span>
            <span className="compare-budget">
              <strong data-none={latest.budget_mwon === null || undefined}>{budget(latest.budget_mwon)}</strong>
              {diff && (
                <small>
                  {diff.year}년보다 {budgetChange(diff.mwon)}
                </small>
              )}
            </span>
            <YearBars years={years} />
            {isEstimated(latest) ? (
              <>
                <LiftPlot value={latest} position={position} status={latest.status} />
                <span className="compare-lift">
                  <strong>{pct(latest.lift_pct)}</strong>
                  <small>{interval(latest.lift_low, latest.lift_high)}</small>
                </span>
              </>
            ) : (
              <span className="compare-none">{latest.status_reason ?? '효과를 추정하지 않았습니다.'}</span>
            )}
            <StatusBadge status={latest.status} lift={latest.lift_pct} />
          </li>
        ))}
      </ol>
    </>
  )
}

/** 해마다의 결산. 막대를 누르면 그 해의 검토서로 간다. */
function YearBars({ years }: { years: FestivalRow['years'] }) {
  const largest = Math.max(...years.map((item) => item.budget_mwon ?? 0))
  return (
    <span className="year-bars">
      {years.map((item) => (
        <Link
          key={item.event_id}
          to={festivalPath(item.event_id)}
          aria-label={`${item.year}년 결산 ${budget(item.budget_mwon)}, 검토서 보기`}
          title={`${item.year}년 결산 ${budget(item.budget_mwon)}`}
        >
          {/* 한 해도 공시하지 않았으면 빈 막대 자리를 두지 않는다. */}
          {largest > 0 && (
            <span>{item.budget_mwon !== null && <i style={{ height: `${(item.budget_mwon / largest) * 100}%` }} />}</span>
          )}
          {`’${String(item.year).slice(2)}`}
        </Link>
      ))}
    </span>
  )
}
