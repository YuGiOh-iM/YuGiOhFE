import type { ResultItem } from '../api/client'
import { interval, pct } from '../format'
import { statusLabel } from '../options'

/**
 * 축제 전과 견준 매출과 축제가 없었을 때와 견준 매출을 위아래 막대로 견준다.
 * 둘의 방향이 같으면 왼쪽 끝에서, 다르면 0% 선에서 양쪽으로 시작한다. 판정이 분명하지 않으면 막대를 비워 둔다.
 */
export function LetterEffect({ result }: { result: ResultItem }) {
  const { naive_pct: before, lift_pct: lift, lift_low: low, lift_high: high, status } = result
  const mixed = before * lift < 0
  const width = mixed ? Math.abs(before - lift) : Math.max(Math.abs(before), Math.abs(lift)) || 1
  const zero = mixed ? -Math.min(before, lift) / width : 0
  const row = (label: string, value: number, tone?: string) => (
    <div data-status={tone}>
      <dt>{label}</dt>
      <dd className="letter-bar" aria-hidden="true">
        {mixed && <s style={{ left: `${zero * 100}%` }} />}
        <i
          style={{
            left: `${(mixed && value < 0 ? zero + value / width : zero) * 100}%`,
            width: `${(Math.abs(value) / width) * 100}%`,
          }}
        />
      </dd>
      <dd>{pct(value)}</dd>
    </div>
  )
  return (
    <div className="letter-effect">
      <dl>
        {row('축제 전과 비교하면', before)}
        {row('축제가 없었을 때와 비교하면', lift, statusLabel(status, lift))}
      </dl>
      <p>90% 구간 {interval(low, high)}</p>
    </div>
  )
}
