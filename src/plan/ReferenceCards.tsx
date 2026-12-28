import { useState } from 'react'
import { Link } from 'react-router'
import type { FestivalItem } from '../api/client'
import { StatusBadge } from '../components'
import { Ornament } from '../decor/Ornament'
import { festivalPath } from '../FestivalTable'
import { budget, interval } from '../format'
import { PHOTOS, thumbSrc } from '../photo/photos'
import { groupFestivals, groupKey, held } from '../room/search'
import { IN_PLAN } from '../room/view'
import { caseConditions } from './conditions'
import { MAX_PICKS } from './picks'
import { isEstimated } from './scale'

const FIRST = 10

type Props = { items: FestivalItem[]; from: string | undefined; picks: string[]; onPick: (id: string) => void }

/** 조건이 비슷한 축제를 사진 카드로 놓고 참고할 축제를 고르게 한다. 여러 해가 맞으면 가장 최근 해만 놓는다. */
export function ReferenceCards({ items, from, picks, onPick }: Props) {
  const [all, setAll] = useState(false)
  const clear = ({ latest }: { latest: FestivalItem }) => Number(latest.status === '공개')
  const groups = groupFestivals(items).sort((a, b) => clear(b) - clear(a) || b.latest.start.localeCompare(a.latest.start))
  const full = picks.length >= MAX_PICKS
  return (
    <>
      <ul className="chooser-cards reference-cards">
        {(all ? groups : groups.slice(0, FIRST)).map((group) => {
          const { latest, years } = group
          const photo = PHOTOS[group.name]
          const picked = picks.includes(latest.event_id)
          return (
            <li key={groupKey(group)} data-open={picked || undefined}>
              <Link className="chooser-face" to={festivalPath(latest.event_id)} state={IN_PLAN}>
                <span className="chooser-photo">
                  {photo ? <img src={thumbSrc(photo)} alt="" loading="lazy" /> : <Ornament date={latest.start} />}
                </span>
                <b>
                  {latest.name} {latest.year}
                </b>
                <small>
                  {latest.city}시{years.length > 1 && ` · 조건이 맞는 해 ${held(years)}`}
                </small>
                <small className="reference-conditions">{caseConditions(latest)}</small>
                <span className="reference-facts">
                  <strong>결산 {budget(latest.budget_mwon)}</strong>
                  <StatusBadge status={latest.status} lift={latest.lift_pct} />
                </span>
                {isEstimated(latest) && <small className="reference-interval">90% 추정 구간 {interval(latest.lift_low, latest.lift_high)}</small>}
              </Link>
              {latest.event_id === from ? (
                <p className="reference-from">처음에 고른 축제</p>
              ) : (
                <button
                  type="button"
                  className="reference-pick"
                  aria-pressed={picked}
                  aria-label={`${latest.name} ${latest.year} 참고하기`}
                  disabled={full && !picked}
                  onClick={() => onPick(latest.event_id)}
                >
                  {picked ? '✓ 참고함' : '참고하기'}
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {!all && groups.length > FIRST && (
        <button type="button" className="more" onClick={() => setAll(true)}>
          {groups.length}개 모두 보기
        </button>
      )}
    </>
  )
}
