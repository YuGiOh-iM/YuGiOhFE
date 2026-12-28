import type { NearbyTotal, ResultItem } from '../api/client'
import { LiftRows } from '../plan/LiftRows'
import { MEANING, nearbyRows } from './nearby-rows'

/** 인접 동은 동마다가 아니라 합계 하나로 계산한다. 불확실한 값이라 구간과 판정을 함께 보여 준다. */
export const Nearby = ({ nearby, host }: { nearby: NearbyTotal; host?: ResultItem }) => (
  <>
    <p>{MEANING[nearby.verdict]}</p>
    <LiftRows rows={nearbyRows(nearby, host)} />
    <p className="note">점은 추정값, 가로선은 90% 구간입니다.</p>
  </>
)
