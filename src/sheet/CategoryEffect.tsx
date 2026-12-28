import type { ResultItem } from '../api/client'
import { StatusBadge } from '../components'
import { interval } from '../format'
import { Amounts } from './Amounts'
import { change, oneSidedNote } from './story'

/** 전체 매출의 결론 아래에 한 업종만 따로 본 결과를 붙인다. 판정에 상관없이 결과가 있으면 같은 모양으로 보여 준다. */
export function CategoryEffect({ result }: { result: ResultItem }) {
  // 분명하지 않은 숫자를 크게 쓰면 늘거나 줄었다고 읽힌다.
  const clear = result.status === '공개'
  return (
    <div className="category-effect" role="group" data-down={(clear && result.lift_pct < 0) || undefined} aria-label={`${result.category} 업종 결과`}>
      <div>
        <p className="category-name">
          {result.category} 업종만 보면 <StatusBadge status={result.status} lift={result.lift_pct} />
        </p>
        <p className="category-size">
          {clear && '축제가 없었을 때보다 '}
          <strong data-unclear={!clear || undefined}>
            {clear ? change(result.lift_pct) : '늘었는지 줄었는지 알 수 없습니다'}
          </strong>
        </p>
        <p>
          추정 범위 <b className="text-accent">{interval(result.lift_low, result.lift_high)}</b> (90% 구간)
        </p>
        {oneSidedNote(result) && <p>{oneSidedNote(result)}</p>}
        <p className="note">참고로 함께 보는 결과입니다. 이 축제의 판정은 전체 매출로만 합니다.</p>
      </div>
      <Amounts result={result} />
    </div>
  )
}
