import { useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import type { FestivalItem } from '../api/client'
import { useFestivals } from '../api/queries'
import { Loaded } from '../components'
import { FestivalCard } from '../map/FestivalCard'
import { FestivalMap } from '../map/FestivalMap'
import { FestivalPicker } from '../map/FestivalPicker'
import { matches, sameFestival } from '../map/search'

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
      축제가 없었다면,
      <br />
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
  const [query, setQuery] = useState('')
  const [hovered, setHovered] = useState<string | null>(null)
  const panel = useRef<HTMLDivElement>(null)

  const items = useMemo(() => festivals.filter((item) => matches(item, city, query)), [festivals, city, query])
  const cities = useMemo(
    () => [...new Set(festivals.map((item) => item.city))].sort((a, b) => a.localeCompare(b, 'ko')),
    [festivals],
  )
  const mapState = useMemo(
    () => ({ city, picked: picked?.event_id ?? null, hovered, shown: new Set(items.map((item) => item.event_id)) }),
    [city, picked, hovered, items],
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

  return (
    <section className="finder">
      <FestivalMap festivals={festivals} state={mapState} panel={panel} onCity={chooseCity} onFestival={pick} />
      <div className="finder-panel" ref={panel}>
        <Intro />
        {picked ? (
          <FestivalCard
            festival={picked}
            years={sameFestival(festivals, picked)}
            onPick={pick}
            onBack={() => setParams(city ? { city } : {}, { replace: true })}
          />
        ) : (
          <FestivalPicker
            cities={cities}
            items={items}
            city={city}
            query={query}
            onCity={chooseCity}
            onQuery={search}
            onPick={pick}
            onHover={setHovered}
          />
        )}
        <p className="legend">
          트리 장식 하나가 축제 한 번입니다. 흰색은 봄, 파란색은 여름, 금색은 가을이고 클수록 결산이 큽니다. 지도 경계는
          통계청 자료입니다.
        </p>
      </div>
    </section>
  )
}
