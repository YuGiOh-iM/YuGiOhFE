import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { FestivalItem } from '../api/client'
import { Choices, FestivalName } from '../components'
import { Ornament } from '../decor/Ornament'
import { festivalPath } from '../festivalPath'
import { PHOTOS, thumbSrc } from '../photo/photos'
import { groupFestivals, groupKey, held, matches, sameFestival } from '../room/search'

/** 기획을 시작할 지난 축제를 사진으로 고른다. 여러 해 열린 축제는 누르면 카드 안에서 해를 고른다. */
export function FestivalChooser({ items }: { items: FestivalItem[] }) {
  // 돌아보기에서 뒤로 와도 보던 시가 그대로 있게 주소에 둔다.
  const [params, setParams] = useSearchParams()
  const city = params.get('city') ?? ''
  const [query, setQuery] = useState('')
  const [opened, setOpened] = useState<string | null>(null)
  const years = useRef<HTMLDivElement>(null)
  // 카드가 화면 아래에 걸쳐 있어도 펼친 해가 보이게 한다.
  useEffect(() => {
    years.current?.scrollIntoView({ block: 'nearest' })
  }, [opened])
  const cities = useMemo(() => [...new Set(items.map((item) => item.city))].sort((a, b) => a.localeCompare(b, 'ko')), [items])
  const groups = groupFestivals(items.filter((item) => matches(item, city, query)))

  const setCity = (next: string) =>
    setParams((previous) => {
      if (next) previous.set('city', next)
      else previous.delete('city')
      return previous
    }, { replace: true })
  const chooseCity = (next: string) => {
    setQuery('')
    setCity(next)
  }
  const search = (next: string) => {
    setQuery(next)
    // 시를 골라 둔 채로 다른 시의 축제를 찾아도 나오게 한다.
    if (city) setCity('')
  }

  return (
    <div className="chooser">
      <label className="chooser-search">
        <span className="unseen">지난 축제 찾기</span>
        <input
          type="search"
          placeholder="축제나 시 이름, 초성으로 찾기"
          autoComplete="off"
          value={query}
          onChange={(event) => search(event.target.value)}
        />
      </label>
      <Choices
        name="city"
        label="시"
        value={city}
        options={[['', '전체'], ...cities.map((name) => [name, name] as const)]}
        onChange={chooseCity}
      />
      <p className="chooser-count" aria-live="polite">
        {groups.length ? `지난 축제 ${groups.length}건` : '맞는 축제가 없습니다. 수원처럼 시 이름으로도 찾을 수 있습니다.'}
      </p>
      <ul className="chooser-cards">
        {groups.map((group) => {
          const key = groupKey(group)
          const photo = PHOTOS[group.name]
          const open = key === opened
          const face = (
            <>
              <span className="chooser-photo">
                {photo ? <img src={thumbSrc(photo)} alt="" loading="lazy" /> : <Ornament date={group.latest.start} />}
              </span>
              <b><FestivalName name={group.name} /></b>
              <small>
                {group.city}시, {held(group.years)}
              </small>
            </>
          )
          return (
            <li key={key} data-open={open || undefined}>
              {group.years.length === 1 ? (
                <Link className="chooser-face" to={reviewPath(group.latest)}>
                  {face}
                </Link>
              ) : (
                <button type="button" className="chooser-face" aria-expanded={open} onClick={() => setOpened(open ? null : key)}>
                  {face}
                </button>
              )}
              {open && (
                <div className="chooser-years" ref={years} role="group" aria-label={`${group.name} 몇 년 축제에서 시작할까요?`}>
                  <span>어느 해에서 시작할까요?</span>
                  {sameFestival(items, group.latest)
                    .toReversed()
                    .map((item) => (
                      <Link key={item.event_id} to={reviewPath(item)}>
                        {item.year}
                      </Link>
                    ))}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

const reviewPath = (festival: FestivalItem) => `${festivalPath(festival.event_id)}/review`
