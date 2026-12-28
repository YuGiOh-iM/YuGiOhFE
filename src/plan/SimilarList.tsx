import { useState } from 'react'
import { Link } from 'react-router'
import type { FestivalItem } from '../api/client'
import { StatusBadge } from '../components'
import { Ornament } from '../decor/Ornament'
import { festivalPath } from '../FestivalTable'
import { budget, interval, pct } from '../format'
import { PHOTOS, thumbSrc } from '../photo/photos'
import { IN_PLAN } from '../room/view'
import { CutNote } from './CutNote'
import { LiftPlot } from './LiftPlot'
import { isEstimated, liftScale } from './scale'

const FIRST = 8

/** 비슷한 축제를 최근 순서로 놓고, 순증률 추정과 90% 구간을 한 축에서 견준다. 순위를 매기지 않는다. */
export function SimilarList({ items, from }: { items: FestivalItem[]; from?: string }) {
  const recent = items.toSorted((a, b) => b.start.localeCompare(a.start))
  const estimated = recent.filter(isEstimated)
  const [all, setAll] = useState(false)
  const position = liftScale(estimated)
  return (
    <>
      {estimated.length > 0 && (
        <p className="note">
          최근 축제부터 놓았습니다. 점은 축제가 없었을 때보다 매출이 달라진 비율의 추정값, 가로선은 실제 값이 있을 법한
          범위(90% 구간)입니다. 가로선이 세로선(0%)에 걸치면 효과가 분명하지 않습니다. 11일 이상 열린 축제는 뺐습니다.
          <CutNote items={estimated} />
        </p>
      )}
      {estimated.length > 0 && (
        <p className="similar-axis" aria-hidden="true">
          <span>
            <span style={{ right: `calc(${100 - position(0)}% + 22px)` }}>← 줄었음</span>
            <b style={{ left: `${position(0)}%` }}>0%</b>
            <span style={{ left: `calc(${position(0)}% + 22px)` }}>늘었음 →</span>
          </span>
        </p>
      )}
      <ol className="similar">
        {(all ? recent : recent.slice(0, FIRST)).map((item) => (
          <li key={item.event_id}>
            <span className="similar-name with-ornament">
              <Hung festival={item} />
              <span>
                <Link to={festivalPath(item.event_id)} state={IN_PLAN}>
                  {item.name} {item.year}
                </Link>
                <small>
                  {item.city}시 {item.main_dong_name ?? '(동 모름)'}, {item.days}일
                  {item.event_id === from && ', 처음에 고른 축제'}
                </small>
              </span>
            </span>
            <span className="similar-budget">
              <small>결산</small> {budget(item.budget_mwon)}
            </span>
            {isEstimated(item) ? (
              <>
                <LiftPlot value={item} position={position} status={item.status} />
                <span className="similar-lift">
                  <strong>{pct(item.lift_pct)}</strong>
                  <small>{interval(item.lift_low, item.lift_high)}</small>
                </span>
              </>
            ) : (
              <span className="similar-none">{item.status_reason ?? '효과를 추정하지 않았습니다.'}</span>
            )}
            <StatusBadge status={item.status} lift={item.lift_pct} />
          </li>
        ))}
      </ol>
      {!all && recent.length > FIRST && (
        <button type="button" className="more" onClick={() => setAll(true)}>
          {recent.length}건 모두 보기
        </button>
      )}
    </>
  )
}

/** 축제 고르기에서 본 사진을 그대로 붙여 알아보기 쉽게 한다. 사진이 없으면 계절 장식을 둔다. */
function Hung({ festival }: { festival: FestivalItem }) {
  const photo = PHOTOS[festival.name]
  return (
    <span className="similar-photo">
      {photo ? <img src={thumbSrc(photo)} alt="" loading="lazy" /> : <Ornament date={festival.start} />}
    </span>
  )
}
