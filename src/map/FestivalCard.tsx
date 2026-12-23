import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import type { FestivalItem } from '../api/client'
import { useFestival } from '../api/queries'
import { Loaded, StatusBadge } from '../components'
import { Ornament } from '../decor/Ornament'
import { festivalPath } from '../FestivalTable'
import { budget } from '../format'
import { verdict } from '../options'
import { Split } from '../Split'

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
      <div className="picked-top">
        <button type="button" className="back" onClick={onBack}>
          목록으로
        </button>
        <h2 ref={heading} tabIndex={-1}>
          <Ornament date={festival.start} />
          {festival.name} {festival.year}
        </h2>
        <p>
          {festival.city}시 {festival.main_dong_name ?? '(동 모름)'}, {festival.start} ~ {festival.end} ({festival.days}
          일)
        </p>
        <p>결산 {budget(festival.budget_mwon)}</p>
      </div>
      <p className="verdict">
        <StatusBadge status={festival.status} lift={festival.lift_pct} /> {verdict(festival.status, festival.lift_pct)}
      </p>
      {festival.status !== null && (
        <Loaded query={detail}>
          {({ results }) => {
            const total = results.find((result) => result.category === '전체')
            return total ? <Split result={total} /> : null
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
      <p className="open-two">
        <Link className="open" to={festivalPath(festival.event_id)}>
          예산 검토서 보기
        </Link>
        <Link className="open open-plain" to={`${festivalPath(festival.event_id)}/review`}>
          축제 돌아보기
        </Link>
      </p>
    </article>
  )
}
