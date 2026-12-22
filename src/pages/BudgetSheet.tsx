import { Link, useParams } from 'react-router'
import { useFestival } from '../api/queries'
import { Loaded, StatusBadge } from '../components'
import { festivalPath } from '../FestivalTable'
import { budget, eokChange, interval, pct } from '../format'
import { verdict } from '../options'

export function BudgetSheet() {
  const { eventId = '' } = useParams()
  const query = useFestival(eventId)
  return (
    <Loaded query={query}>
      {({ festival, results, nearby, overlaps }) => (
        <>
          <h1>
            {festival.name} {festival.year}
          </h1>
          <p className="note">
            {festival.city} {festival.main_dong_name}, {festival.start} ~ {festival.end}, 결산 {budget(festival.budget_mwon)}
          </p>
          <section>
            <h2>
              판정 <StatusBadge status={festival.status} />
            </h2>
            <p>{verdict(festival.status, festival.lift_pct)}</p>
            {festival.status_reason && <p>사유: {festival.status_reason}</p>}
            {festival.lift_per_100m_won !== null && (
              <p>예산 1억 원당 순증 추정액: {eokChange(festival.lift_per_100m_won)}</p>
            )}
          </section>
          {results.length > 0 && (
            <section>
              <h2>업종별 결과</h2>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>업종</th>
                      <th>축제 전과 비교</th>
                      <th>축제가 없었을 때와 비교 (90% 구간)</th>
                      <th>순증 추정액</th>
                      <th>판정</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((result) => (
                      <tr key={result.category}>
                        <td>{result.category}</td>
                        <td>{pct(result.naive_pct)}</td>
                        <td>
                          {pct(result.lift_pct)} ({interval(result.lift_low, result.lift_high)})
                        </td>
                        <td>{eokChange(result.lift_won)}</td>
                        <td>
                          <StatusBadge status={result.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
          {nearby.length > 0 && (
            <section>
              <h2>인접 동 변화</h2>
              <ul>
                {nearby.map((dong) => (
                  <li key={dong.dong_name}>
                    {dong.dong_name}: {pct(dong.change_pct)} ({eokChange(dong.change_won)})
                  </li>
                ))}
              </ul>
            </section>
          )}
          {overlaps.length > 0 && (
            <section>
              <h2>겹친 일</h2>
              <ul>
                {overlaps.map((overlap, index) => (
                  <li key={index}>
                    {overlap.kind}: {overlap.note}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <p>
            <Link to={`${festivalPath(eventId)}/review`}>이 축제 돌아보기</Link>
          </p>
        </>
      )}
    </Loaded>
  )
}
