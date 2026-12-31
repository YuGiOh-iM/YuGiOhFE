import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import type { FestivalItem } from '../api/client'
import { useFestival } from '../api/queries'
import { FestivalName, Held, Loaded, StatusBadge, YearLabel } from '../components'
import { Ornament } from '../decor/Ornament'
import { festivalPath } from '../festivalPath'
import { budget } from '../format'
import { verdict } from '../options'
import { FestivalPhoto } from '../photo/FestivalPhoto'
import { LetterEffect } from './LetterEffect'

type Props = {
  festival: FestivalItem
  /** 다른 해에 열린 같은 축제. 지금 보는 해도 들어 있다. */
  years: FestivalItem[]
  onPick: (eventId: string) => void
  /** 목록에서 앞(-1)이나 뒤(1)의 축제로 넘긴다. 넘길 축제가 없으면 비어 있다. */
  onStep?: (step: -1 | 1) => void
  onClose: () => void
}

/** 트리에서 고른 축제를 알려 주는 편지. 자세한 근거는 예산 검토서에서 본다. */
export function FestivalLetter({ festival, years, onPick, onStep, onClose }: Props) {
  // 분석 전인 축제는 불러올 상세 결과가 없다.
  const detail = useFestival(festival.status === null ? '' : festival.event_id)
  const heading = useRef<HTMLHeadingElement>(null)
  const body = useRef<HTMLDivElement>(null)
  // 편지가 열리면 화면 낭독기와 키보드가 새 내용에서 시작하게 한다.
  useEffect(() => heading.current?.focus({ preventScroll: true }), [])
  useEffect(() => {
    body.current?.scrollTo(0, 0)
  }, [festival.name])

  return (
    <article
      className="letter"
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose()
      }}
    >
      <span className="letter-ornament" aria-hidden="true">
        <Ornament date={festival.start} />
      </span>
      <button type="button" className="letter-close" aria-label="닫기" onClick={onClose}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 5l14 14M19 5L5 19" />
        </svg>
      </button>
      <div className="letter-body" ref={body}>
        <h2 ref={heading} tabIndex={-1}>
          <FestivalName name={festival.name} /> <YearLabel year={festival.year} />
        </h2>
        <p className="letter-when">
          {festival.city}시 {festival.main_dong_name ?? '(동 모름)'}, <Held festival={festival} />
          <br />
          결산 {budget(festival.budget_mwon)}
        </p>
        <FestivalPhoto festival={festival} />
        <p className="verdict">
          <StatusBadge status={festival.status} lift={festival.lift_pct} />
          <span>{verdict(festival.status, festival.lift_pct)}</span>
        </p>
        {festival.status !== null && (
          <Loaded query={detail}>
            {({ results }) => {
              const total = results.find((result) => result.category === '전체')
              return total ? <LetterEffect result={total} /> : null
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
      </div>
      <div className="letter-foot">
        {onStep && <Arrow label="앞 축제" path="M14 5l-7 7 7 7" onClick={() => onStep(-1)} />}
        <Link className="open" to={festivalPath(festival.event_id)}>
          예산 검토서 보기
        </Link>
        {onStep && <Arrow label="다음 축제" path="M10 5l7 7-7 7" onClick={() => onStep(1)} />}
      </div>
    </article>
  )
}

const Arrow = ({ label, path, onClick }: { label: string; path: string; onClick: () => void }) => (
  <button type="button" className="letter-step" aria-label={label} onClick={onClick}>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} />
    </svg>
  </button>
)
