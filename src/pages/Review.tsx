import { Link, useParams } from 'react-router'
import { useFestival } from '../api/queries'
import { Loaded } from '../components'
import { festivalPath } from '../FestivalTable'
import { pctPoint } from '../format'

const KINDS = ['시간대', '업종', '연령', '성별'] as const
const share = (ratio: number) => `${(ratio * 100).toFixed(1)}%`

export function Review() {
  const { eventId = '' } = useParams()
  const query = useFestival(eventId)
  return (
    <Loaded query={query}>
      {({ festival, composition }) => (
        <>
          <h1>
            {festival.name} {festival.year} 돌아보기
          </h1>
          <p className="note">
            축제 전 같은 요일과 비교한 매출 구성비의 차이입니다. 축제 효과 추정치가 아닙니다.
          </p>
          {composition.length === 0 && <p>아직 분석하지 않은 축제입니다.</p>}
          {KINDS.map((kind) => {
            const rows = composition.filter((row) => row.kind === kind)
            if (rows.length === 0) return null
            return (
              <section key={kind}>
                <h2>{kind}</h2>
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>{kind}</th>
                        <th>축제 전</th>
                        <th>축제 기간</th>
                        <th>차이</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => (
                        <tr key={row.label}>
                          <td>{row.label}</td>
                          <td>{share(row.before)}</td>
                          <td>{share(row.during)}</td>
                          <td>{pctPoint(row.during - row.before)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )
          })}
          <p>
            <Link to={festivalPath(eventId)}>예산 검토서 보기</Link>
          </p>
        </>
      )}
    </Loaded>
  )
}
