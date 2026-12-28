import { lazy, Suspense } from 'react'
import { Link, Outlet, useLocation, useMatch, useParams } from 'react-router'
import type { FestivalDetail } from '../api/client'
import { changeFrom } from '../budget/compare'
import { useFestival, useFestivals } from '../api/queries'
import { Held, Loaded, StatusBadge } from '../components'
import { festivalPath } from '../FestivalTable'
import { budget, budgetChange, interval, pct } from '../format'
import { SheetPaper } from '../report/SheetPaper'
import { sameFestival } from '../room/search'
import { BUDGET_CHOICES, OpinionForm, useOpinion } from '../opinion/OpinionForm'
import { verdict } from '../options'
import { checksFor, dependsOnMethod } from '../sheet/checks'
import { Nearby } from '../sheet/Nearby'
import { YearHistory } from '../sheet/YearHistory'
import { Split } from '../Split'

// 그래프 도구가 커서 검토서를 열 때만 받는다.
const DailyChart = lazy(() => import('../sheet/DailyChart'))
const ALL = {}

export function BudgetSheet() {
  const { eventId = '' } = useParams()
  const query = useFestival(eventId)
  return <Loaded query={query}>{(detail) => <Sheet key={eventId} detail={detail} />}</Loaded>
}

function Sheet({ detail }: { detail: FestivalDetail }) {
  const { festival, results, daily } = detail
  const festivals = useFestivals(ALL)
  const years = festivals.data ? sameFestival(festivals.data.items, festival) : []
  const change = changeFrom(
    years.filter((item) => item.start < festival.start),
    festival,
  )
  const [opinion, setOpinion] = useOpinion(festival.event_id)
  // 예상 질문 창이 열려 있으면 그 문서를 인쇄한다
  const asking = useMatch('/festivals/:eventId/questions') !== null
  const { state } = useLocation()
  const total = results.find((result) => result.category === '전체')
  return (
    <article className="sheet">
      {!asking && <SheetPaper detail={detail} years={years} change={change} opinion={opinion} />}
      <Outlet />
      <div className="hero">
        <p className="hero-top">
          <Link to={`/budget?city=${encodeURIComponent(festival.city)}`}>{festival.city}시 축제와 비교하기</Link>
          <Link to={`${festivalPath(festival.event_id)}/review`}>이 축제로 내년 기획하기</Link>
          <Link to={`/?festival=${encodeURIComponent(festival.event_id)}`}>홈에서 보기</Link>
        </p>
        <p className="hero-name">
          <b>
            {festival.name} {festival.year}
          </b>{' '}
          {festival.city}시 {festival.main_dong_name ?? '(동 모름)'}, <Held festival={festival} />
          {!total && `, 결산 ${budget(festival.budget_mwon)}`}
        </p>
        <h1>{verdict(festival.status, festival.lift_pct)}</h1>
        <p className="hero-status">
          <StatusBadge status={festival.status} lift={festival.lift_pct} />
          {festival.status_reason && ` 사유: ${festival.status_reason}`}
        </p>
        {dependsOnMethod(detail) && (
          <p className="hero-caution">
            다른 계산 방법으로는 같은 판정이 나오지 않았습니다. 이 결과만으로 예산을 정하지 마세요.
          </p>
        )}

        {total && (
          <div className="answer">
            <div>
              <Split result={total} />
              {total.lift_pct > 0 && total.naive_pct > total.lift_pct && (
                <p className="note">
                  막대 전체가 축제 전보다 늘어난 매출이고, 오른쪽 부분이 그중 축제 덕분으로 추정되는 몫입니다.
                </p>
              )}
            </div>
            <dl className="amounts">
              <div>
                <dt>이 해의 결산</dt>
                <dd>{budget(festival.budget_mwon)}</dd>
              </div>
              {change && (
                <div>
                  <dt>{change.year}년 결산과 비교하면</dt>
                  <dd>{budgetChange(change.mwon)}</dd>
                </div>
              )}
            </dl>
          </div>
        )}
        <p className="hero-actions">
          <Link to={`${festivalPath(festival.event_id)}/questions`} state={state}>
            시의회 예상 질문 보기
          </Link>
          <button type="button" onClick={() => window.print()}>
            인쇄하거나 PDF로 저장
          </button>
        </p>
      </div>

      {daily.length > 0 && (
        <section>
          <h2>날짜별 매출은 예측보다 높았을까요?</h2>
          <Suspense fallback={<p className="daily-plot">그래프를 불러오는 중입니다.</p>}>
            <DailyChart daily={daily} start={festival.start} end={festival.end} />
          </Suspense>
        </section>
      )}

      {results.length > 1 && (
        <section>
          <h2>어떤 업종이 달라졌을까요?</h2>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>업종</th>
                  <th>축제 전과 비교</th>
                  <th>축제가 없었을 때와 비교 (90% 구간)</th>
                  <th>판정</th>
                </tr>
              </thead>
              <tbody>
                {results.map((result) => (
                  <tr key={result.category}>
                    <td>{result.category}</td>
                    <td>{pct(result.naive_pct)}</td>
                    <td>
                      <b>{pct(result.lift_pct)}</b> <span className="range">({interval(result.lift_low, result.lift_high)})</span>
                    </td>
                    <td>
                      <StatusBadge status={result.status} lift={result.lift_pct} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {detail.nearby && (
        <section>
          <h2>옆 동네 손님이 옮겨 온 걸까요?</h2>
          <Nearby nearby={detail.nearby} host={total} />
        </section>
      )}

      {years.length > 1 && (
        <section>
          <h2>예산을 더 쓴 해에 효과도 컸을까요?</h2>
          <YearHistory years={years} current={festival.event_id} />
          <p className="note">막대는 결산, 아래 숫자는 축제가 없었을 때보다 매출이 달라진 비율의 추정과 90% 구간입니다.</p>
        </section>
      )}

      <section className="before-change">
        <h2>예산을 바꾸기 전에 확인하세요</h2>
        <ul className="checks">
          {checksFor(detail).map((check) => (
            <li key={check.text}>
              <label>
                <input type="checkbox" />
                <span>{check.text}</span>
              </label>
              {check.source && <a href={check.source}>출처</a>}
            </li>
          ))}
        </ul>
      </section>
      <OpinionForm title="검토 의견을 남기세요" opinion={opinion} onChange={setOpinion} choices={BUDGET_CHOICES} />
      <section className="next-step">
        <div>
          <h2>시의회 예산 심의에서 무엇을 물을까요?</h2>
          <p>이 축제의 예산을 두고 나올 만한 질문과, 근거를 붙인 답을 미리 준비하세요.</p>
        </div>
        <Link className="open" to={`${festivalPath(festival.event_id)}/questions`} state={state}>
          예상 질문과 답변 보기
        </Link>
      </section>
      <section className="next-step">
        <div>
          <h2>내년에도 이 축제를 준비하나요?</h2>
          <p>언제, 어디에서 더 썼는지 돌아보고, 비슷한 축제를 찾아 기획 메모까지 씁니다.</p>
        </div>
        <Link className="open" to={`${festivalPath(festival.event_id)}/review`}>
          이 축제로 내년 기획하기
        </Link>
      </section>
    </article>
  )
}
