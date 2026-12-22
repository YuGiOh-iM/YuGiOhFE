import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import type { FestivalItem } from '../api/client'
import { useFestival } from '../api/queries'
import { Loaded, StatusBadge } from '../components'
import { festivalPath } from '../FestivalTable'
import { budget, interval, pct } from '../format'
import { verdict } from '../options'

type Props = {
  festival: FestivalItem
  /** 다른 해에 열린 같은 축제. 지금 보는 해도 들어 있다. */
  years: FestivalItem[]
  onPick: (eventId: string) => void
  onBack: () => void
}

/** 지도에서 고른 축제의 요약. 자세한 근거는 예산 검토서에서 본다. */
export function FestivalCard({ festival, years, onPick, onBack }: Props) {
  // 분석 전인 축제는 불러올 상세 결과가 없다.
  const detail = useFestival(festival.status === null ? '' : festival.event_id)
  const heading = useRef<HTMLHeadingElement>(null)
  // 목록이 카드로 바뀌면 화면 낭독기와 키보드가 새 내용에서 시작하게 한다.
  useEffect(() => heading.current?.focus({ preventScroll: true }), [])

  return (
    <article className="picked">
      <button type="button" className="back" onClick={onBack}>
        목록으로
      </button>
      <h2 ref={heading} tabIndex={-1}>
        {festival.name} {festival.year}
      </h2>
      <p>
        {festival.city}시 {festival.main_dong_name ?? '(동 모름)'}, {festival.start} ~ {festival.end} ({festival.days}일)
      </p>
      <p>결산 {budget(festival.budget_mwon)}</p>
      <p className="verdict">
        <StatusBadge status={festival.status} /> {verdict(festival.status, festival.lift_pct)}
      </p>
      {festival.status !== null && (
        <Loaded query={detail}>
          {({ results }) => {
            const total = results.find((result) => result.category === '전체')
            return total ? <Split before={total.naive_pct} lift={total.lift_pct} low={total.lift_low} high={total.lift_high} /> : null
          }}
        </Loaded>
      )}
      {years.length > 1 && (
        <div className="years" role="group" aria-label="다른 해의 같은 축제">
          {years.map((item) => (
            <button
              key={item.event_id}
              type="button"
              aria-pressed={item.event_id === festival.event_id}
              onClick={() => onPick(item.event_id)}
            >
              {item.year}
              <small>{budget(item.budget_mwon)}</small>
            </button>
          ))}
        </div>
      )}
      <Link className="open" to={festivalPath(festival.event_id)}>
        예산 검토서 보기
      </Link>
    </article>
  )
}

/** 늘어난 매출을 축제가 없어도 늘었을 몫과 축제 덕분으로 나눈다. 둘로 나눌 수 없으면 숫자만 쓴다. */
function Split({ before, lift, low, high }: { before: number; lift: number; low: number; high: number }) {
  return (
    <div className="split">
      {lift > 0 && before > lift && (
        <div className="split-bar" aria-hidden="true">
          <i style={{ flexGrow: (before - lift) * 100 }} />
          <b style={{ flexGrow: lift * 100 }} />
        </div>
      )}
      <dl>
        <div>
          <dt>축제 전과 비교하면</dt>
          <dd>{pct(before)}</dd>
        </div>
        <div>
          <dt>축제가 없었을 때와 비교하면</dt>
          <dd>{pct(lift)}</dd>
          <dd className="range">90% 구간 {interval(low, high)}</dd>
        </div>
      </dl>
    </div>
  )
}
