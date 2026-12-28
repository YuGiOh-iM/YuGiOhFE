import type { ResultItem } from '../api/client'
import { interval, pct } from '../format'
import { Amounts } from './Amounts'
import { effectLine } from './story'

/** 검토서의 결론. 비율을 100만 원 기준의 금액으로 바꿔 크기를 떠올리게 한다. */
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
        실제 매출액은 공개하지 않아 100만 원을 기준으로 바꿨습니다. 실제 차이는 {interval(low, high)} 사이일 수 있습니다(90% 구간).
      </p>
    </div>
  )
}
