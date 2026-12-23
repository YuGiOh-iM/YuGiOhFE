import { useSearchParams } from 'react-router'
import { type FestivalFilter, useFestivals } from '../api/queries'
import { Loaded, Select } from '../components'
import { Hero } from '../decor/Hero'
import { FestivalTable } from '../FestivalTable'
import { CATEGORIES, CITIES, TYPES, YEARS } from '../options'

export function FestivalList() {
  // 고른 조건을 주소에 남겨서 새로고침하거나 공유해도 그대로 보이게 한다.
  const [params, setParams] = useSearchParams()
  const get = (key: string) => params.get(key) ?? ''
  const set = (key: string) => (value: string) =>
    setParams(
      (previous) => {
        if (value) previous.set(key, value)
        else previous.delete(key)
        return previous
      },
      { replace: true },
    )

  const query = useFestivals({
    city: get('city') || undefined,
    year: Number(get('year')) || undefined,
    category: get('category') || undefined,
    type: (get('type') || undefined) as FestivalFilter['type'],
  })
  const same = (values: readonly (string | number)[]) => values.map((v) => [String(v), String(v)] as const)

  return (
    <>
      <Hero>
        <h1>축제 고르기</h1>
        <div className="filters">
          <Select label="시" value={get('city')} onChange={set('city')} options={same(CITIES)} />
          <Select label="연도" value={get('year')} onChange={set('year')} options={same(YEARS)} />
          <Select label="업종" value={get('category')} onChange={set('category')} options={same(CATEGORIES)} />
          <Select label="유형" value={get('type')} onChange={set('type')} options={same(TYPES)} />
        </div>
      </Hero>
      <Loaded query={query}>
        {({ items }) =>
          items.length === 0 ? (
            <p className="list-count">조건에 맞는 축제가 없습니다. 조건을 하나 줄여 보세요.</p>
          ) : (
            <>
              <p className="list-count">축제 {items.length}건</p>
              <div className="panel">
                <FestivalTable items={items} />
              </div>
            </>
          )
        }
      </Loaded>
    </>
  )
}
