import type { NearbyTotal, ResultItem } from '../api/client'
import type { LiftRow } from '../plan/LiftRows'

export const MEANING: Record<NearbyTotal['verdict'], string> = {
  늘었다: '옆 동네 매출도 함께 늘어난 것으로 추정됩니다.',
  줄었다: '옆 동네 매출은 줄어든 것으로 추정됩니다. 손님이 옮겨 왔을 수 있습니다.',
  '구분 안 됨': '옆 동네 매출이 늘었는지 줄었는지 구분되지 않습니다. 손님이 옮겨 오지 않았다는 뜻은 아닙니다.',
}

/** 축제가 열린 동을 맨 위에 두어, 옆 동네가 그와 함께 움직였는지 견줄 수 있게 한다. */
export const nearbyRows = (nearby: NearbyTotal, host?: ResultItem): LiftRow[] => [
  ...(host
    ? [{ name: '축제가 열린 동', lift_pct: host.lift_pct, range: [host.lift_low, host.lift_high] as const, status: host.status }]
    : []),
  { name: '옆 동네 합계', lift_pct: nearby.change_pct, range: [nearby.change_low, nearby.change_high] },
  { name: '두 곳을 합치면', lift_pct: nearby.combined_pct, range: [nearby.combined_low, nearby.combined_high] },
]
