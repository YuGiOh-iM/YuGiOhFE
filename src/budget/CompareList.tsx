import { Link } from 'react-router'
import { FestivalName, StatusBadge, YearLabel } from '../components'
import { Ornament } from '../decor/Ornament'
import { festivalPath } from '../festivalPath'
import { PHOTOS, thumbSrc } from '../photo/photos'
import { liftRange } from '../plan/scale'
import { BudgetCell, LiftCell } from './cells'
import type { FestivalRow } from './compare'

/**
 * 축제를 결산과 매출 변화의 막대 두 개로 나란히 견준다. 막대는 줄끼리 같은 길이 기준을 쓴다.
 * 해마다의 결산과 90% 구간은 검토서에 있어 여기에는 적지 않는다.
 */
export function CompareList({ rows, category, budgetSearch }: { rows: FestivalRow[]; category: string; budgetSearch: string }) {
  const largest = Math.max(...rows.map(({ item }) => item.budget_mwon ?? 0))
  const range = liftRange(rows.map(({ item }) => item))
  return (
    <>
      <p className="compare-head" aria-hidden="true">
        <span>축제</span>
        <span>공시 결산</span>
        <span>{category ? `${category} 업종` : '카드'} 매출 변화 추정</span>
      </p>
      <ol className="compare">
        {rows.map(({ name, city, item }) => (
          <li key={item.event_id}>
            <span className="compare-name">
              <span className="compare-photo">
                {PHOTOS[name] ? <img src={thumbSrc(PHOTOS[name])} alt="" loading="lazy" /> : <Ornament date={item.start} />}
              </span>
              <span>
                <Link to={festivalPath(item.event_id)} state={{ budgetSearch }}><FestivalName name={name} /></Link>
                <small>
                  {city}시 <YearLabel year={item.year} />
                </small>
              </span>
            </span>
            <BudgetCell mwon={item.budget_mwon} largest={largest} />
            <LiftCell item={item} range={range} />
            <StatusBadge status={item.status} lift={item.lift_pct} />
          </li>
        ))}
      </ol>
    </>
  )
}
