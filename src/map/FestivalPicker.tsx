import type { FestivalItem } from '../api/client'
import { StatusBadge } from '../components'
import { Ornament } from '../decor/Ornament'
import { groupFestivals } from './search'

type Props = {
  cities: string[]
  /** 검색과 시 조건에 맞는 축제 */
  items: FestivalItem[]
  city: string
  query: string
  onCity: (city: string) => void
  onQuery: (query: string) => void
  onPick: (eventId: string) => void
  onHover: (eventId: string | null) => void
}

export function FestivalPicker({ cities, items, city, query, onCity, onQuery, onPick, onHover }: Props) {
  const groups = groupFestivals(items)
  const first = groups[0]
  return (
    <div className="picker">
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          if (query && first) onPick(first.latest.event_id)
        }}
      >
        <label className="unseen" htmlFor="festival-search">
          축제 찾기
        </label>
        <input
          id="festival-search"
          type="search"
          placeholder="축제나 시 이름으로 찾기"
          autoComplete="off"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
        />
      </form>
      <div className="cities" role="group" aria-label="시로 골라 보기">
        {['', ...cities].map((name) => (
          <button key={name} type="button" aria-pressed={name === city} onClick={() => onCity(name)}>
            {name || '전체'}
          </button>
        ))}
      </div>
      <div className="found">
        <p className="count" aria-live="polite">
          {groups.length ? (
            <>
              축제 {groups.length}개 <small>가장 최근 해의 결과</small>
            </>
          ) : (
            '맞는 축제가 없습니다. 수원처럼 시 이름으로도 찾을 수 있습니다.'
          )}
        </p>
      <ul onPointerLeave={() => onHover(null)}>
        {groups.map(({ name, city: groupCity, years, latest }) => (
          <li key={latest.event_id}>
            <button
              type="button"
              onClick={() => onPick(latest.event_id)}
              onPointerEnter={() => onHover(latest.event_id)}
              onFocus={() => onHover(latest.event_id)}
              onBlur={() => onHover(null)}
            >
              <Ornament date={latest.start} />
              <b>{name}</b>
              <small>
                {groupCity}시,{' '}
                {years.length > 1 ? `${years[0]}~${years.at(-1)}년 중 ${years.length}번` : `${years[0]}년`}
              </small>
              <StatusBadge status={latest.status} lift={latest.lift_pct} />
            </button>
          </li>
        ))}
      </ul>
      </div>
    </div>
  )
}
