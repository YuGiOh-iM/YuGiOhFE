import { Link, useParams } from 'react-router'
import type { CompositionItem } from '../api/client'
import { useFestival } from '../api/queries'
import { Loaded } from '../components'
import { festivalPath } from '../FestivalTable'
import { pctPoint } from '../format'
import { planPath } from '../plan/conditions'
import { PlanSteps } from '../plan/PlanSteps'
import { headline } from '../review/headline'
import { Reviews } from '../review/Reviews'

const QUESTIONS = [
  ['시간대', '평소보다 언제 더 썼을까요?'],
  ['업종', '어디에 더 썼을까요?'],
  ['연령', '어느 연령이 더 썼을까요?'],
  ['성별', '남녀 비중은 달라졌을까요?'],
] as const
const share = (ratio: number) => `${(ratio * 100).toFixed(1)}%`

export function Review() {
  const { eventId = '' } = useParams()
  const query = useFestival(eventId)
  return (
    <Loaded query={query}>
      {({ festival, composition, reviews }) => (
        <article className="sheet">
          <div className="hero">
            <PlanSteps current={0} from={eventId} search={planPath(festival).split('?')[1]!} />
            <p className="hero-top">
              <Link to={festivalPath(eventId)}>예산 검토서 보기</Link>
            </p>
            <p className="hero-name">
              <b>
                {festival.name} {festival.year}
              </b>{' '}
              {festival.city}시 {festival.main_dong_name ?? '(동 모름)'}, {festival.start} ~ {festival.end} (
              {festival.days}일)
            </p>
            <h1>{headline(composition)}</h1>
            {composition.length > 0 && (
              <p className="lead">
                축제 전 같은 요일과 비교한 매출 구성비입니다. 소비 모습의 차이일 뿐, 축제 효과를 추정한 값이 아닙니다.
              </p>
            )}
          </div>
          {composition.length > 0 && (
            <>
              <ul className="chart-key share-key">
                <li data-key="before">축제 전 같은 요일</li>
                <li data-key="now">축제 기간</li>
              </ul>
              <div className="shares">
                {QUESTIONS.map(([kind, question]) => {
                  const rows = composition.filter((row) => row.kind === kind)
                  return rows.length > 0 && <Shares key={kind} kind={kind} question={question} rows={rows} />
                })}
              </div>
            </>
          )}
          {/* 후기 칸이 없는 옛 API에서는 아무것도 보여 주지 않는다. */}
          {reviews !== undefined && <Reviews reviews={reviews} />}
          <section className="next-step next-plan">
            <div>
              <h2>내년에는 무엇을 바꿔 볼까요?</h2>
              <p>기간, 계절, 장소, 공휴일이 비슷했던 다른 축제의 예산과 효과를 함께 보세요.</p>
            </div>
            <Link className="open" to={planPath(festival)}>
              비슷한 축제 찾기
            </Link>
          </section>
        </article>
      )}
    </Loaded>
  )
}

function Shares({ kind, question, rows }: { kind: string; question: string; rows: CompositionItem[] }) {
  const largest = Math.max(...rows.flatMap((row) => [row.before, row.during]))
  const bar = (ratio: number) => ({ width: `${(ratio / largest) * 100}%` })
  return (
    <section>
      <h2>{question}</h2>
      <table>
        <thead>
          <tr>
            <th>{kind}</th>
            <th>매출 구성비</th>
            <th>차이</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row">{row.label}</th>
              <td>
                <span className="share-bar" data-key="before">
                  <span>
                    <i style={bar(row.before)} />
                  </span>
                  {share(row.before)}
                </span>
                <span className="share-bar" data-key="now">
                  <span>
                    <i style={bar(row.during)} />
                  </span>
                  {share(row.during)}
                </span>
              </td>
              <td>
                <b>{pctPoint(row.during - row.before)}</b>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
