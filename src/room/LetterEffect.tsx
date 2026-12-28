import type { ResultItem } from '../api/client'
import { interval, pct } from '../format'
import { Amounts } from '../sheet/Amounts'

/** 축제가 없었을 때와 실제 매출을 막대 두 개로 견준다. 축제 전 7일과 다른 까닭은 설명할 자리가 있는 검토서에서만 보인다. */
export const LetterEffect = ({ result }: { result: ResultItem }) => (
  <div className="letter-effect">
    <Amounts result={{ lift_pct: result.lift_pct, status: result.status }} />
    <p>
      축제가 없었을 때보다 매출이 <b>{pct(result.lift_pct)}</b>
      <br />
      90% 구간 {interval(result.lift_low, result.lift_high)}
    </p>
  </div>
)
