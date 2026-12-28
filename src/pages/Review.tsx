import { Link, useParams, useSearchParams } from 'react-router'
import type { CompositionItem } from '../api/client'
import { useFestival } from '../api/queries'
import { Held, Loaded, YearLabel } from '../components'
import { festivalPath } from '../FestivalTable'
import { pctPoint } from '../format'
import { planPath } from '../plan/conditions'
import { PlanSteps } from '../plan/PlanSteps'
import { Tag, type TagIcon } from '../plan/Tag'
import { headline } from '../review/headline'
import { reviewHighlights } from '../review/overview'
import { Reviews } from '../review/Reviews'
import { IN_PLAN } from '../room/view'

/** 두 줄의 높이가 비슷하도록 항목이 많은 질문과 적은 질문을 나눠 놓는다. */
const COLUMNS = [
  [
    ['시간대', '매출 비중이 달라진 시간대', 'time'],
    ['성별', '남녀 비중은 달라졌을까요?', 'people'],
  ],
  [
    ['업종', '매출 비중이 달라진 업종', 'shop'],
    ['연령', '매출 비중이 달라진 연령대', 'person'],
  ],
] as const
/** 0.1%p 단위로 견준 차이 */
const change = (row: CompositionItem) => Math.round((row.during - row.before) * 1000) / 1000
const share = (ratio: number) => `${(ratio * 100).toFixed(1)}%`

export function Review() {
  const { eventId = '' } = useParams()
  const query = useFestival(eventId)
  const [params] = useSearchParams()
  return (
    <Loaded query={query}>
      {({ festival, composition, reviews }) => {
        const next = planPath(festival, params)
        const search = next.slice(next.indexOf('?'))
        const highlights = reviewHighlights(reviews)
        return (
          <article className="sheet chalk review">
            <div className="hero">
              <PlanSteps current={0} from={eventId} search={search.slice(1)} />
              <p className="hero-top">
                <Link to="/plan">다른 축제 고르기</Link>
                <Link to={festivalPath(eventId)} state={IN_PLAN}>
                  예산 검토서 보기
                </Link>
              </p>
              <p className="hero-name">
                <b>
                  {festival.name} <YearLabel year={festival.year} />
                </b>{' '}
                {festival.city}시 {festival.main_dong_name ?? '(동 모름)'}, <Held festival={festival} />
              </p>
              <h1>{headline(composition)}</h1>
              {composition.length > 0 && (
                <p className="lead">
                  축제 전 같은 요일과 비교한 매출 구성비입니다. 소비 모습의 차이일 뿐, 축제 효과를 추정한 값이 아닙니다.
                </p>
              )}
            </div>
            {highlights.length > 0 && (
              <aside className="review-highlights" aria-label="내년 운영에 참고할 후기">
                <ul>
                  {highlights.map(({ sentiment, keyword, count }) => (
                    <li key={sentiment}>
                      <b>{sentiment === '좋았던 점' ? '유지할 점' : '보완할 점'}</b>{' '}
                      <span className="text-accent">{keyword}</span> · {count}건 언급
                    </li>
                  ))}
                </ul>
                <Link to={`/plan/memo${search}#review-evidence`}>후기 근거를 메모에 넣기</Link>
              </aside>
            )}
            {composition.length > 0 && (
              <>
                <ul className="chart-key share-key">
                  <li data-key="before">축제 전 같은 요일</li>
                  <li data-key="now">축제 기간</li>
                </ul>
                <div className="shares">
                  {COLUMNS.map((questions) => (
                    <div key={questions[0][0]}>
                      {questions.map(([kind, question, icon]) => {
                        const rows = composition.filter((row) => row.kind === kind)
                        return rows.length > 0 && <Shares key={kind} kind={kind} question={question} icon={icon} rows={rows} />
                      })}
                    </div>
                  ))}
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
              <Link className="open mobile-primary" to={next}>
                비슷한 축제 찾기
              </Link>
            </section>
          </article>
        )
      }}
    </Loaded>
  )
}

type SharesProps = { kind: string; question: string; icon: TagIcon; rows: CompositionItem[] }

function Shares({ kind, question, icon, rows }: SharesProps) {
  const largest = Math.max(...rows.flatMap((row) => [row.before, row.during]))
  // 비중이 가장 커진 줄을 칠해 먼저 보이게 한다.
  const most = Math.max(...rows.map(change))
  const top = most > 0 ? rows.find((row) => change(row) === most) : undefined
  const bar = (ratio: number) => ({ width: `${(ratio / largest) * 100}%` })
  return (
    <section data-kind={kind}>
      <h2>
        <Tag icon={icon}>{question}</Tag>
      </h2>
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
            <tr key={row.label} data-top={row === top || undefined}>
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
                {row === top && <small>가장 커짐</small>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
