import type { ResultItem } from '../api/client'
import { interval, pct } from '../format'
import { Amounts } from '../sheet/Amounts'

/** 축제가 없었다면 100만 원 팔렸을 것으로 놓고, 직전 7일과 실제 매출을 막대로 견준다. */
export const LetterEffect = ({ result }: { result: ResultItem }) => (
  <div className="letter-effect">
    <Amounts result={result} />
    <p>
      축제가 없었을 때보다 매출이 <b>{pct(result.lift_pct)}</b>
      <br />
      100만 원 기준, 90% 구간 {interval(result.lift_low, result.lift_high)}
    </p>
  </div>
)
