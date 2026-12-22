import { Link } from 'react-router'
import { useFestival, useSummary } from '../api/queries'
import { Loaded } from '../components'
import { interval, pct, pctPoint } from '../format'

export function Home() {
  const summary = useSummary()
  return (
    <>
      <h1>축제 때 늘어난 매출, 정말 축제 때문일까요?</h1>
      <p className="lead">축제 기간의 실제 카드 매출을 축제가 없었다면 나왔을 매출과 비교합니다.</p>
      <Loaded query={summary}>
        {(data) => (
          <>
            {data.featured_event_id && <Featured eventId={data.featured_event_id} />}
            {data.inflation_median !== null && data.inflation_min !== null && data.inflation_max !== null && (
              <section>
                <h2>전후 비교는 효과를 얼마나 부풀릴까요?</h2>
                <p>
                  <strong className="number">{pctPoint(data.inflation_median)}</strong> 중앙값, 축제마다{' '}
                  {pctPoint(data.inflation_min)} ~ {pctPoint(data.inflation_max)}
                </p>
                <p className="note">
                  효과가 없어도 우연히 '공개'로 나올 수 있는 축제는 약 {data.expected_false_positive.toFixed(1)}건입니다.
                </p>
              </section>
            )}
            {data.types.length > 0 && (
              <section>
                <h2>유형별 평균 순증률</h2>
                <ul>
                  {data.types.map((type) => (
                    <li key={type.type}>
                      {type.type} {type.count}건: {pct(type.lift_pct)} (90% 구간 {interval(type.lift_low, type.lift_high)})
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </Loaded>
      <section className="cards">
        <Link className="card" to="/festivals">
          <strong>내년 예산을 검토해요</strong>
          축제를 골라 순증액과 판정을 확인합니다.
        </Link>
        <Link className="card" to="/plan">
          <strong>내년 축제를 계획해요</strong>
          조건이 비슷한 지난 축제와 비교합니다.
        </Link>
      </section>
    </>
  )
}

function Featured({ eventId }: { eventId: string }) {
  const query = useFestival(eventId)
  return (
    <Loaded query={query}>
      {({ festival, results }) => {
        const total = results.find((result) => result.category === '전체')
        if (!total) return null
        return (
          <section>
            <h2>
              {festival.name} {festival.year}, {festival.main_dong_name} 전체 업종
            </h2>
            <dl className="compare">
              <div>
                <dt>축제 전과 비교하면</dt>
                <dd className="number">{pct(total.naive_pct)}</dd>
              </div>
              <div>
                <dt>축제가 없었을 때와 비교하면</dt>
                <dd className="number">{pct(total.lift_pct)}</dd>
                <dd>
                  {total.status}, 90% 구간 {interval(total.lift_low, total.lift_high)}
                </dd>
              </div>
            </dl>
          </section>
        )
      }}
    </Loaded>
  )
}
