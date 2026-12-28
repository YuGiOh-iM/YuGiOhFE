import { Link } from 'react-router'
import type { FestivalItem } from './api/client'
import { StatusBadge } from './components'
import { Ornament } from './decor/Ornament'
import { budget, interval, pct } from './format'

export const festivalPath = (eventId: string) => `/festivals/${encodeURIComponent(eventId)}`

export function FestivalTable({ items, budgetSearch }: { items: FestivalItem[]; budgetSearch: string }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>축제</th>
            <th>기간</th>
            <th>개최 동</th>
            <th>결산</th>
            <th>판정</th>
            <th>매출 효과 추정 (90% 구간)</th>
            <th>보기</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.event_id}>
              <td>
                <span className="with-ornament">
                  <Ornament date={item.start} />
                  <b>
                    {item.city} {item.name} {item.year}
                  </b>
                </span>
              </td>
              <td>
                {item.start} ~ {item.end}
              </td>
              <td>{item.main_dong_name ?? '모름'}</td>
              <td>{budget(item.budget_mwon)}</td>
              <td>
                <StatusBadge status={item.status} lift={item.lift_pct} />
              </td>
              <td>{publishedLift(item)}</td>
              <td className="links">
                <Link to={festivalPath(item.event_id)} state={{ budgetSearch }}>검토서</Link>
                <Link to={`${festivalPath(item.event_id)}/review`}>돌아보기</Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** 목록에는 `공개` 축제의 숫자만 쓴다. 나머지는 상세 화면에서 판정과 함께 보여 준다. */
function publishedLift({ status, lift_pct, lift_low, lift_high }: FestivalItem) {
  if (status !== '공개' || lift_pct === null || lift_low === null || lift_high === null) return '-'
  return `${pct(lift_pct)} (${interval(lift_low, lift_high)})`
}
