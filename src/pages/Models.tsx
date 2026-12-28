import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { ModelComparison } from '../api/client'
import { useModelComparison } from '../api/queries'
import { Choices, Loaded, YearLabel } from '../components'
import { festivalPath } from '../FestivalTable'
import { ErrorBar } from '../models/ErrorBar'
import { closest, reach, subject } from '../models/errors'
import { CITIES } from '../options'

const FIRST = 10

/** 축제가 없던 동네의 매출을 여러 모델로 맞혀 보고 실제 매출과 견준다. */
export function Models() {
  const query = useModelComparison()
  return (
    <article className="sheet models">
      <div className="hero">
        <h1>우리 예측은 얼마나 맞을까요?</h1>
        <p className="lead">축제가 없던 동네의 매출을 예측해 보고, 실제 매출과 얼마나 달랐는지 견줬습니다.</p>
      </div>
      <Loaded query={query}>
        {(data) => (
          <>
            <Averages data={data} />
            <Events data={data} />
            <section>
              <h2>이렇게 시험했습니다</h2>
              <ol className="model-steps">
                <li>축제가 열린 날짜에 축제가 없던 다른 시의 동네를 고릅니다.</li>
                <li>모델에 그 동네의 지난 매출을 보여 주고, 그날의 매출을 예측하게 합니다.</li>
                <li>축제가 없었으니 예측과 실제가 같아야 합니다. 다른 만큼이 모델의 오차입니다.</li>
              </ol>
              <p className="note">모델마다 배운 기간이 다릅니다. 위의 모델 설명에 함께 적었습니다.</p>
            </section>
          </>
        )}
      </Loaded>
    </article>
  )
}

function Averages({ data: { models, events, test_count } }: { data: ModelComparison }) {
  const limit = reach(models)
  return (
    <section>
      <h2>{subject(closest(models).name)} 가장 정확했습니다</h2>
      <p>
        해마다 따로 센 축제 {events.length}개의 날짜로 모두 {test_count.toLocaleString()}번 시험했습니다. 막대는 열 번 가운데 아홉 번의 오차가 들어간
        범위이고, 짧을수록 정확합니다.
      </p>
      <p className="error-axis" aria-hidden="true">
        <span>실제가 예측보다 적음</span>
        <span>실제가 예측보다 많음</span>
      </p>
      <ul className="model-list">
        {models.map((model, order) => (
          <li key={model.key}>
            <b>{model.name}</b>
            <ErrorBar order={order} range={model} limit={limit} />
            <p>
              {model.description} 하루 매출은 평균 {(model.daily_error * 100).toFixed(1)}% 빗나갔고, 축제 {events.length}개 가운데{' '}
              {model.best_count}개에서 가장 정확했습니다.
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Events({ data: { models, events } }: { data: ModelComparison }) {
  const [params, setParams] = useSearchParams()
  const [all, setAll] = useState(false)
  const city = CITIES.find((name) => name === params.get('city')) ?? ''
  const found = events.filter((event) => !city || event.city === city)
  const shown = all ? found : found.slice(0, FIRST)
  // 시를 바꿔도 막대 길이를 견줄 수 있게 전체 축제로 자를 정한다.
  const limit = reach(events.flatMap((event) => event.scores))
  return (
    <section>
      <h2>축제 날짜마다 견주기</h2>
      <Choices
        name="model-city"
        label="축제가 열린 시"
        value={city}
        options={[['', '전체'], ...CITIES.map((name) => [name, name] as const)]}
        onChange={(value) => setParams(value ? { city: value } : {}, { replace: true })}
      />
      <ul className="model-key">
        {models.map((model, order) => (
          <li key={model.key} data-model={order}>
            {model.name}
          </li>
        ))}
      </ul>
      {found.length === 0 && <p>이 시에는 시험한 축제가 없습니다.</p>}
      <ul className="model-events">
        {shown.map((event) => (
          <li key={event.event_id}>
            <span>
              <Link to={festivalPath(event.event_id)}>{event.name}</Link> <YearLabel year={event.year} />
              <small>
                {event.city}시 축제 · 다른 시의 동네 {event.test_count}곳에서 시험
              </small>
            </span>
            <dl>
              {event.scores.map((score, order) => (
                <div key={score.model}>
                  <dt className="unseen">{models[order]!.name}</dt>
                  <dd>
                    <ErrorBar order={order} range={score} limit={limit} />
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      {found.length > shown.length && (
        <button type="button" onClick={() => setAll(true)}>
          나머지 축제 {found.length - shown.length}개 보기
        </button>
      )}
    </section>
  )
}
