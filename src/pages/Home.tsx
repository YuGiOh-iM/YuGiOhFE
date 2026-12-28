import { useMemo } from 'react'
import { Loaded } from '../components'
import { FestivalLetter } from '../room/FestivalLetter'
import { FestivalPicker } from '../room/FestivalPicker'
import { groupKey, sameFestival } from '../room/search'
import { useFinder } from '../room/Stage'
import { Title } from '../Title'

export function Home() {
  const { festivals, picked, groups, city, query, chooseCity, search, pick, pickGroup, hover, close } = useFinder()
  const items = festivals.data?.items
  const cities = useMemo(
    () => [...new Set(items?.map((item) => item.city))].sort((a, b) => a.localeCompare(b, 'ko')),
    [items],
  )
  const pickedKey = picked ? groupKey(picked) : null
  const step = (by: -1 | 1) => {
    const at = groups.findIndex((group) => groupKey(group) === pickedKey)
    const next = groups[at < 0 ? 0 : (at + by + groups.length) % groups.length]
    if (next) pick(next.latest.event_id)
  }

  return (
    <>
      <div className="finder-panel">
        <div className="intro">
          <Title />
          <p>경기도 축제가 열렸을 때 <strong className="text-accent-inverse">지역 카드 매출</strong>이 어떻게 달라졌는지 살펴보세요.</p>
        </div>
        <Loaded query={festivals}>
          {() => (
            <FestivalPicker
              cities={cities}
              groups={groups}
              city={city}
              query={query}
              picked={pickedKey}
              onCity={chooseCity}
              onQuery={search}
              onPick={pickGroup}
              onHover={hover}
            />
          )}
        </Loaded>
      </div>
      {picked && items && (
        <FestivalLetter
          festival={picked}
          years={sameFestival(items, picked)}
          onPick={pick}
          onStep={groups.length > 1 ? step : undefined}
          onClose={close}
        />
      )}
    </>
  )
}
