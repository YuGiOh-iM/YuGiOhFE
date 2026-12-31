import { useState } from 'react'
import { Link } from 'react-router'
import type { FestivalItem } from '../api/client'
import { BudgetCell, LiftCell } from '../budget/cells'
import { FestivalName, StatusBadge, YearLabel } from '../components'
import { Ornament } from '../decor/Ornament'
import { festivalPath } from '../festivalPath'
import { budget, interval } from '../format'
import { PHOTOS, thumbSrc } from '../photo/photos'
import { groupFestivals, groupKey, held } from '../room/search'
import { IN_PLAN } from '../room/view'
import { caseConditions } from './conditions'
import { MAX_PICKS } from './picks'
import { isEstimated, liftRange } from './scale'
import { isClear } from './sideBySide'

const FIRST = 10

type Props = { items: FestivalItem[]; from: string | undefined; picks: string[]; onPick: (id: string) => void }

/** 조건이 비슷한 축제를 사진 카드로 놓고 참고할 축제를 고르게 한다. 여러 해가 맞으면 가장 최근 해만 놓는다. */
export function ReferenceCards({ items, from, picks, onPick }: Props) {
  const [all, setAll] = useState(false)
  const clear = ({ latest }: { latest: FestivalItem }) => Number(latest.status === '공개')
  const groups = groupFestivals(items).sort((a, b) => clear(b) - clear(a) || b.latest.start.localeCompare(a.latest.start))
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
                <b className="reference-title">
                  <span><FestivalName name={latest.name} /></span>
                  <YearLabel year={latest.year} />
                </b>
                <small>
                  {latest.city}시{years.length > 1 && ` · 조건이 맞는 해 ${held(years)}`}
                </small>
                <small className="reference-conditions">{caseConditions(latest)}</small>
                <span className="reference-facts">
                  <strong>결산 {budget(latest.budget_mwon)}</strong>
                  <StatusBadge status={latest.status} lift={latest.lift_pct} />
                </span>
                {isEstimated(latest) && <small className="reference-interval">90% 추정 구간 <span className="text-accent">{interval(latest.lift_low, latest.lift_high)}</span></small>}
              </Link>
              <ReferenceAction item={latest} from={from} picks={picks} onPick={onPick} />
            </li>
          )
        })}
      </ul>
      {!all && groups.length > FIRST && (
        <button type="button" className="more" onClick={() => setAll(true)}>
          {groups.length}건 모두 보기
        </button>
      )}
    </>
  )
}

/** 축제가 적을 때 이름, 결산, 매출, 선택을 한 줄에서 비교한다. 매출이 많이 늘어난 축제부터 놓고, 추정하지 않은 축제는 뒤에 둔다. */
export function ReferenceRows({ items, from, picks, onPick }: Props) {
  const largest = Math.max(0, ...items.map((item) => item.budget_mwon ?? 0))
  const range = liftRange(items.filter(isClear))
  const lift = (item: FestivalItem) => (isClear(item) ? item.lift_pct : -Infinity)
  const rows = items.toSorted((a, b) => (lift(a) === lift(b) ? 0 : lift(b) - lift(a)))
  return (
    <>
      <div className="case-columns" aria-hidden="true">
        <span>축제</span>
        <span>공시 결산</span>
        <span>카드 매출 변화 추정</span>
        <span>기획 메모</span>
      </div>
      <ul className="case-list">
        {rows.map((item) => (
          <li key={item.event_id} className="case-row" data-picked={picks.includes(item.event_id) || undefined}>
            <div className="case-title">
              <Link className="reference-title" to={festivalPath(item.event_id)} state={IN_PLAN}>
                <span className="reference-name">{item.name}</span>
                <YearLabel year={item.year} />
              </Link>
              <small>{item.city}시 · {caseConditions(item)}</small>
            </div>
            <div className="case-budget">
              <span className="case-field">공시 결산</span>
              <BudgetCell mwon={item.budget_mwon} largest={largest} />
            </div>
            <div className="case-effect">
              <span className="case-field">카드 매출 변화 추정</span>
              {item.status !== '효과 불분명' && <LiftCell item={item} range={range} />}
              {isEstimated(item) && (
                <small>
                  <StatusBadge status={item.status} lift={item.lift_pct} /> 90% 구간{' '}
                  <span className="text-accent">{interval(item.lift_low, item.lift_high)}</span>
                </small>
              )}
            </div>
            <ReferenceAction item={item} from={from} picks={picks} onPick={onPick} />
          </li>
        ))}
      </ul>
    </>
  )
}

function ReferenceAction({ item, from, picks, onPick }: Omit<Props, 'items'> & { item: FestivalItem }) {
  if (item.event_id === from) return <p className="reference-from">기준으로 고른 축제</p>
  const picked = picks.includes(item.event_id)
  return (
    <button
      type="button"
      className="reference-pick"
      aria-pressed={picked}
      aria-label={`${item.name} ${item.year} 참고하기`}
      disabled={picks.length >= MAX_PICKS && !picked}
      onClick={() => onPick(item.event_id)}
    >
      {picked ? '✓ 참고함' : '참고하기'}
    </button>
  )
}
