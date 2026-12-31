import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { FestivalName, StatusBadge } from '../components'
import { Ornament } from '../decor/Ornament'
import { PHOTOS, thumbSrc } from '../photo/photos'
import { type FestivalGroup, groupKey, held } from './search'

type Props = {
  cities: string[]
  /** 검색과 시 조건에 맞는 축제 */
  groups: FestivalGroup[]
  city: string
  query: string
  picked: string | null
  onCity: (city: string) => void
  onQuery: (query: string) => void
  onPick: (key: string) => void
  onHover: (key: string | null) => void
}

export function FestivalPicker({ cities, groups, city, query, picked, onCity, onQuery, onPick, onHover }: Props) {
  const first = groups[0]
  const list = useRef<HTMLUListElement>(null)
  // 트리나 화살표로 골라도 목록에서 그 축제가 보이게 한다.
  useEffect(() => {
    if (picked) list.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' })
  }, [picked])
  // 휴대폰에서는 시 단추가 옆으로 넘어가므로, 고른 시가 가운데 보이게 한다.
  const cityRow = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const row = cityRow.current
    const button = row?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (row && button) row.scrollLeft += button.getBoundingClientRect().left - row.getBoundingClientRect().left - (row.clientWidth - button.clientWidth) / 2
  }, [city])
  return (
    <div className="picker">
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          if (query && first) onPick(groupKey(first))
        }}
      >
        <label className="unseen" htmlFor="festival-search">
          축제 찾기
        </label>
        <input
          id="festival-search"
          type="search"
          placeholder="축제나 시 이름, 초성으로 찾기"
          autoComplete="off"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
        />
      </form>
      <div className="home-actions" aria-label="업무 바로가기" role="group">
        <Link to={city ? `/budget?city=${encodeURIComponent(city)}` : '/budget'}>축제 예산 비교</Link>
        <Link to={city ? `/plan?city=${encodeURIComponent(city)}` : '/plan'}>축제 기획 시작</Link>
      </div>
      <div className="cities" ref={cityRow} role="group" aria-label="시로 골라 보기">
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
              축제 {groups.length}건 <small>가장 최근 해의 결과</small>
            </>
          ) : (
            '맞는 축제가 없습니다. 수원처럼 시 이름으로도 찾을 수 있습니다.'
          )}
        </p>
        <ul ref={list} onPointerLeave={() => onHover(null)}>
          {groups.map((group) => {
            const { name, years, latest } = group
            const key = groupKey(group)
            const photo = PHOTOS[name]
            return (
              <li key={key}>
                <button
                  type="button"
                  aria-current={key === picked || undefined}
                  onClick={() => onPick(key)}
                  onPointerEnter={() => onHover(key)}
                  onFocus={() => onHover(key)}
                  onBlur={() => onHover(null)}
                >
                  <span className="hung">
                    {photo ? <img className="thumb" src={thumbSrc(photo)} alt="" /> : <Ornament date={latest.start} />}
                  </span>
                  <b><FestivalName name={name} /></b>
                  <small>
                    {group.city}시, {held(years)}
                  </small>
                  <StatusBadge status={latest.status} lift={latest.lift_pct} />
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
