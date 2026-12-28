import type { ResultItem } from '../api/client'
import { interval, pct } from '../format'
import { Amounts } from './Amounts'
import { effectLine } from './story'

/** 검토서의 결론. 매출이 얼마나 달라졌는지 막대로 견준다. */
export function Effect({ result }: { result: ResultItem }) {
  const { lift_pct: lift, lift_low: low, lift_high: high } = result
  return (
    <div className="effect">
      <p className="effect-size">
        축제가 없었을 때보다 매출이 <strong>{pct(lift)}</strong>
      </p>
      <p className="effect-line">{effectLine(result)}</p>
      <Amounts result={result} />
      <p className="note">
        막대는 축제가 없었을 때의 매출을 기준으로 견준 비율이고, 축제 전 7일은 축제가 시작하기 바로 전 7일의 하루 평균 매출입니다. 실제 차이는 {interval(low, high)} 사이일 수 있습니다(90% 구간).
      </p>
    </div>
  )
}
