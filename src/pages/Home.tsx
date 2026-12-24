import { useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import type { FestivalItem } from '../api/client'
import { useFestivals } from '../api/queries'
import { Loaded } from '../components'
import { FestivalLetter } from '../room/FestivalLetter'
import { FestivalPicker } from '../room/FestivalPicker'
import { FestivalRoom } from '../room/FestivalRoom'
import { groupFestivals, groupKey, matches, sameFestival } from '../room/search'

const ALL = {}

export function Home() {
  const festivals = useFestivals(ALL)
  if (festivals.data) return <Finder festivals={festivals.data.items} />
  return (
    <section className="finder">
      <div className="finder-panel">
        <Intro />
        <Loaded query={festivals}>{() => null}</Loaded>
      </div>
    </section>
  )
}

const Intro = () => (
  <div className="intro">
    <h1>
      축제가 없었다면, <br />
      이만큼 팔렸을까요?
    </h1>
    <p>경기도 축제가 정말 매출을 늘렸는지, 축제별로 확인해 보세요.</p>
  </div>
)

function Finder({ festivals }: { festivals: FestivalItem[] }) {
  // 고른 시와 축제를 주소에 남겨서, 검토서에서 돌아오거나 공유해도 그대로 보이게 한다.
  const [params, setParams] = useSearchParams()
  const city = params.get('city') ?? ''
  const picked = festivals.find((item) => item.event_id === params.get('festival'))
  const pickedKey = picked ? groupKey(picked) : null
  const [query, setQuery] = useState('')
  const [hovered, setHovered] = useState<string | null>(null)
  const panel = useRef<HTMLDivElement>(null)

  const everything = useMemo(() => groupFestivals(festivals), [festivals])
  const groups = useMemo(
    () => groupFestivals(festivals.filter((item) => matches(item, city, query))),
    [festivals, city, query],
  )
  const cities = useMemo(
    () => [...new Set(festivals.map((item) => item.city))].sort((a, b) => a.localeCompare(b, 'ko')),
    [festivals],
  )
  const roomState = useMemo(
    () => ({ city, picked: pickedKey, hovered, shown: new Set(groups.map(groupKey)) }),
    [city, pickedKey, hovered, groups],
  )

  const chooseCity = (next: string) => {
    setQuery('')
    setParams(next ? { city: next } : {}, { replace: true })
  }
  const search = (next: string) => {
    setQuery(next)
    // 시를 골라 둔 채로 다른 시의 축제를 찾아도 나오게 한다.
    if (city) setParams({}, { replace: true })
  }
  const pick = (eventId: string) => {
    setHovered(null)
    setParams({ ...(city && { city }), festival: eventId }, { replace: picked !== undefined })
  }
  const pickGroup = (key: string) => {
    const group = everything.find((item) => groupKey(item) === key)
    if (group) pick(group.latest.event_id)
  }
  const close = () => setParams(city ? { city } : {}, { replace: true })
  const step = (by: -1 | 1) => {
    const at = groups.findIndex((group) => groupKey(group) === pickedKey)
    const next = groups[at < 0 ? 0 : (at + by + groups.length) % groups.length]
    if (next) pick(next.latest.event_id)
  }

  return (
    <section className="finder">
      <FestivalRoom groups={everything} state={roomState} panel={panel} onPick={pickGroup} onClear={close} />
      <div className="finder-panel" ref={panel}>
        <Intro />
        <FestivalPicker
          cities={cities}
          groups={groups}
          city={city}
          query={query}
          picked={pickedKey}
          onCity={chooseCity}
          onQuery={search}
          onPick={pickGroup}
          onHover={setHovered}
        />
      </div>
      {picked && (
        <FestivalLetter
          festival={picked}
          years={sameFestival(festivals, picked)}
          onPick={pick}
          onStep={groups.length > 1 ? step : undefined}
          onClose={close}
        />
      )}
    </section>
  )
}
