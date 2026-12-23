import type { NearbyTotal } from '../api/client'
import { eokChange, interval, pct } from '../format'

const MEANING: Record<NearbyTotal['verdict'], string> = {
  늘었다: '옆 동네 매출도 함께 늘어난 것으로 추정됩니다.',
  줄었다: '옆 동네 매출은 줄어든 것으로 추정됩니다. 손님이 옮겨 왔을 수 있습니다.',
  '구분 안 됨': '옆 동네 매출이 늘었는지 줄었는지 구분되지 않습니다. 손님이 옮겨 오지 않았다는 뜻은 아닙니다.',
}

/** 인접 동은 동마다가 아니라 합계 하나로 계산한다. 불확실한 값이라 구간과 판정을 함께 보여 준다. */
export function Nearby({ nearby }: { nearby: NearbyTotal }) {
  return (
    <>
      <p>{MEANING[nearby.verdict]}</p>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>지역</th>
              <th>축제가 없었을 때와 비교 (90% 구간)</th>
              <th>금액 추정</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>옆 동네 합계</td>
              <td>
                <b>{pct(nearby.change_pct)}</b> ({interval(nearby.change_low, nearby.change_high)})
              </td>
              <td>{eokChange(nearby.change_won)}</td>
            </tr>
            <tr>
              <td>축제가 열린 동과 합치면</td>
              <td>
                <b>{pct(nearby.combined_pct)}</b> ({interval(nearby.combined_low, nearby.combined_high)})
              </td>
              <td>{eokChange(nearby.combined_won)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  )
}
