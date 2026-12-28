import { lazy, Suspense } from 'react'
import { Link, Outlet, useLocation, useMatch, useParams } from 'react-router'
import type { FestivalDetail } from '../api/client'
import { changeFrom } from '../budget/compare'
import { useFestival, useFestivals, useSummary } from '../api/queries'
import { Held, Loaded, StatusBadge, YearLabel } from '../components'
import { festivalPath } from '../FestivalTable'
import { budget, interval, pct } from '../format'
import { SheetPaper } from '../report/SheetPaper'
import { sameFestival } from '../room/search'
import { viewOf } from '../room/view'
import { BUDGET_CHOICES, OpinionForm, useOpinion } from '../opinion/OpinionForm'
import { verdict } from '../options'
import { isEstimated } from '../plan/scale'
import { checksFor, dependsOnMethod, mixedNote } from '../sheet/checks'
import { Effect } from '../sheet/Effect'
import { Spent } from '../sheet/Spent'
import { Nearby } from '../sheet/Nearby'
import { yearLine } from '../sheet/story'
import { Why } from '../sheet/Why'
import { YearEffects } from '../sheet/YearEffects'
import { YearHistory } from '../sheet/YearHistory'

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
  const summary = useSummary()
  const printPending = festivals.isPending || summary.isPending
  const years = festivals.data ? sameFestival(festivals.data.items, festival) : []
  const change = changeFrom(
    years.filter((item) => item.start < festival.start),
    festival,
  )
  const [opinion, setOpinion] = useOpinion(festival.event_id)
  // 예상 질문 창이 열려 있으면 그 문서를 인쇄한다
  const asking = useMatch('/festivals/:eventId/questions') !== null
  const location = useLocation()
  const { state } = location
  // 기획하다가 참고로 연 검토서에서 새 기획을 또 시작하게 하지 않는다.
  const planning = viewOf(location) === 'plan'
  const estimated = years.some(isEstimated)
  const total = results.find((result) => result.category === '전체')
  return (
    <article className="sheet budget-sheet">
      {!asking && <SheetPaper detail={detail} years={years} change={change} opinion={opinion} />}
      <Outlet />
      <div className="hero">
        <p className="hero-top">
          <Link to={`/budget?${new URLSearchParams({ city: festival.city, year: String(festival.year) })}`}>{festival.year}년 {festival.city}시 축제와 비교하기</Link>
          <Link to={`/?festival=${encodeURIComponent(festival.event_id)}`}>홈에서 보기</Link>
        </p>
        <h1>{festival.name} <YearLabel year={festival.year} /> 예산 검토서</h1>
        <p className="hero-name">
          {festival.city}시 {festival.main_dong_name ?? '(동 모름)'}, <Held festival={festival} />
          {!total && `, 공시 결산 ${budget(festival.budget_mwon)}`}
        </p>
        <p className="hero-decision">{verdict(festival.status, festival.lift_pct)}</p>
        {/* 나머지 판정은 제목이 이미 같은 말을 한다. */}
        {(festival.status === '효과 불분명' || festival.status_reason) && (
          <p className="hero-status">
            <StatusBadge status={festival.status} lift={festival.lift_pct} />
            {festival.status_reason && ` 사유: ${festival.status_reason}`}
          </p>
        )}
        {dependsOnMethod(detail) && (
          <p className="hero-caution">
            다른 계산 방법으로는 같은 판정이 나오지 않았습니다. 이 결과만으로 예산을 정하지 마세요.
          </p>
        )}

        <p className="hero-actions">
          <Link className="council-link" to={`${festivalPath(festival.event_id)}/questions`} state={state}>시의회 예상 질문</Link>
          <button type="button" disabled={printPending} onClick={() => window.print()}>
            {printPending ? 'PDF 준비 중' : '검토서 PDF로 저장'}
          </button>
        </p>
        {total && (
          <div className="result">
            <Effect result={total} />
            <Spent year={festival.year} mwon={festival.budget_mwon} change={change} />
          </div>
        )}
      </div>

      {years.length > 1 && (
        <section>
          <h2>{estimated ? '지난 축제와 비교하면 어땠을까요?' : '해마다 얼마를 썼을까요?'}</h2>
          {estimated ? (
            <>
              {yearLine(years, festival) && <p>{yearLine(years, festival)}</p>}
              <YearEffects years={years} current={festival.event_id} />
            </>
          ) : (
            <YearHistory years={years} current={festival.event_id} />
          )}
        </section>
      )}

      {total && (
        <section>
          <h2>왜 이런 결과가 나왔을까요?</h2>
          <Why detail={detail} total={total} />
        </section>
      )}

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

      <section className="before-change">
        <h2>예산을 바꾸기 전에 확인하세요</h2>
        {mixedNote(detail) && <p>{mixedNote(detail)}</p>}
        <ul className="checks">
          {checksFor(detail).map((check) => (
            <li key={check.text}>
              <label>
                <input
                  type="checkbox"
                  checked={opinion.checked.includes(check.text)}
                  onChange={({ target }) =>
                    setOpinion({
                      checked: target.checked
                        ? [...opinion.checked, check.text]
                        : opinion.checked.filter((text) => text !== check.text),
                    })
                  }
                />
                <span>{check.text}</span>
              </label>
              {check.source && <a href={check.source}>출처</a>}
            </li>
          ))}
        </ul>
      </section>
      <OpinionForm title="검토 의견을 남기세요" opinion={opinion} onChange={setOpinion} choices={BUDGET_CHOICES} save="검토서 PDF로 저장"
          printPending={printPending} />
      {!planning && (
        <section className="next-step">
          <div>
            <h2>내년에도 이 축제를 준비하나요?</h2>
            <p>언제, 어디에서 더 썼는지 돌아보고, 비슷한 축제를 찾아 기획 메모까지 씁니다.</p>
          </div>
          <Link className="open" to={`${festivalPath(festival.event_id)}/review`}>
            이 축제로 내년 기획하기
          </Link>
        </section>
      )}
    </article>
  )
}
