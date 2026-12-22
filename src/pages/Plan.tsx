import { useState } from 'react'
import { type SimilarFilter, useSimilar } from '../api/queries'
import { Loaded, Select } from '../components'
import { FestivalTable } from '../FestivalTable'
import { budget, interval } from '../format'

const FEW = 5

export function Plan() {
  const [filter, setFilter] = useState<SimilarFilter>({})
  const query = useSimilar(filter)
  const set = (key: 'length' | 'season' | 'place') => (value: string) =>
    setFilter((previous) => ({ ...previous, [key]: value || undefined }))

  return (
    <>
      <h1>새 축제 계획</h1>
      <p className="lead">조건이 비슷한 지난 축제를 찾습니다. 새 축제의 매출을 예측하지는 않습니다.</p>
      <div className="filters">
        <Select
          label="기간"
          value={filter.length ?? ''}
          onChange={set('length')}
          options={[
            ['short', '1~3일'],
            ['week', '4~10일'],
          ]}
        />
        <Select
          label="계절"
          value={filter.season ?? ''}
          onChange={set('season')}
          options={[
            ['spring', '봄 (3~5월)'],
            ['summer', '여름 (6~8월)'],
            ['autumn', '가을 (9~11월)'],
            ['winter', '겨울 (12~2월)'],
          ]}
        />
        <Select
          label="장소"
          value={filter.place ?? ''}
          onChange={set('place')}
          options={[
            ['dong', '동'],
            ['eupmyeon', '읍·면'],
          ]}
        />
        <Select
          label="공휴일"
          value={filter.holiday == null ? '' : String(filter.holiday)}
          onChange={(value) =>
            setFilter((previous) => ({ ...previous, holiday: value === '' ? undefined : value === 'true' }))
          }
          options={[
            ['true', '겹침'],
            ['false', '안 겹침'],
          ]}
        />
      </div>
      <Loaded query={query}>
        {(data) =>
          data.count === 0 ? (
            <p>조건이 비슷한 축제가 없습니다. 조건을 하나 줄여 보세요.</p>
          ) : (
            <>
              <dl className="compare">
                <div>
                  <dt>비슷한 축제</dt>
                  <dd className="number">{data.count}건</dd>
                  {data.count < FEW && <dd>사례가 적으니 참고만 하세요.</dd>}
                </div>
                <div>
                  <dt>결산 가운데 값</dt>
                  <dd className="number">{budget(data.budget_median_mwon)}</dd>
                </div>
                <div>
                  <dt>순증률 추정의 범위</dt>
                  <dd className="number">
                    {data.lift_min !== null && data.lift_max !== null ? interval(data.lift_min, data.lift_max) : '분석 전'}
                  </dd>
                  <dd>분석한 축제 {data.analyzed_count}건</dd>
                </div>
              </dl>
              <FestivalTable items={data.items} />
            </>
          )
        }
      </Loaded>
    </>
  )
}
