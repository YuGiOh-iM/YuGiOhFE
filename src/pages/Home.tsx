import { useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { FestivalItem } from '../api/client'
import { useFestivals, useSummary } from '../api/queries'
import { Loaded } from '../components'
import { interval, pct, pctPoint } from '../format'
import { FestivalCard } from '../map/FestivalCard'
import { FestivalMap } from '../map/FestivalMap'
import { FestivalPicker } from '../map/FestivalPicker'
import { LiftPlot } from '../plan/LiftPlot'
import { liftScale } from '../plan/scale'
import { matches, sameFestival } from '../map/search'

const ALL = {}

export function Home() {
  const festivals = useFestivals(ALL)
  return (
    <>
      {festivals.data ? (
        <Finder festivals={festivals.data.items} />
      ) : (
        <section className="finder">
          <div className="finder-panel">
            <Intro />
            <Loaded query={festivals}>{() => null}</Loaded>
          </div>
        </section>
      )}
      <Entries />
      <Findings />
    </>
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

/** 지도에서 축제를 고르지 않아도 하려는 일로 바로 들어가게 한다. */
const Entries = () => (
  <div className="page entries">
    <Link to="/budget">
      <b>내년 예산을 검토하고 있어요</b>
      <span>시를 고르면 축제마다 결산, 해마다의 변화, 매출 효과를 나란히 보고 검토서를 인쇄합니다.</span>
      <strong>예산 검토 시작하기</strong>
    </Link>
    <Link to="/plan">
      <b>다음 축제를 준비하고 있어요</b>
      <span>지난 축제를 돌아보고, 조건이 비슷한 축제의 예산과 효과를 찾아 한 장짜리 기획 메모로 만듭니다.</span>
      <strong>축제 기획 시작하기</strong>
    </Link>
  </div>
)

/** 축제 전체를 모아 본 결과. 분석이 끝난 값만 보여 준다. */
function Findings() {
  const { data } = useSummary()
  if (!data) return null
  const { inflation_median: median, inflation_min: min, inflation_max: max } = data
  const { placebo_median: placebo, placebo_low: low, placebo_high: high } = data
  const position = liftScale(data.types)
  return (
    <div className="page findings">
      {(data.headline !== null || median !== null) && (
        <section>
          <h2>{data.headline ?? '전후 비교는 얼마나 정확할까요?'}</h2>
          {median !== null && min !== null && max !== null && (
            <>
              <p className="big">{pctPoint(median)}</p>
              <p>
                축제 전후만 비교한 값과 모델이 추정한 효과의 차이입니다. 가운데 값이고, 축제마다 {pctPoint(min)} ~{' '}
                {pctPoint(max)}로 다릅니다.
              </p>
            </>
          )}
          {placebo !== null && low !== null && high !== null && (
            <p>
              축제가 없던 동에서도 전후 비교는 보통 {pctPoint(placebo)}, 90%는 {pctPoint(low)} ~ {pctPoint(high)} 안에서
              빗나갔습니다.
            </p>
          )}
        </section>
      )}
      {data.types.length > 0 && (
        <section>
          <h2>축제 유형별 평균 순증률</h2>
          <ul className="types">
            {data.types.map((type) => (
              <li key={type.type}>
                <span>
                  <b>{type.type}</b>
                  <small>{type.count}건</small>
                </span>
                <LiftPlot value={type} position={position} />
                <span>
                  <strong>{pct(type.lift_pct)}</strong>
                  <small>{interval(type.lift_low, type.lift_high)}</small>
                </span>
              </li>
            ))}
          </ul>
          <p className="note">
            점은 평균 추정, 가로선은 90% 구간, 세로선은 0%입니다. 효과가 없어도 우연히 증가나 감소로 판정될 수 있는
            축제는 최대 {data.expected_false_positive.toFixed(1)}건입니다.
          </p>
        </section>
      )}
    </div>
  )
}
