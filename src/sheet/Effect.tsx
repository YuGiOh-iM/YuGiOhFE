import type { ResultItem } from '../api/client'
import { interval } from '../format'
import { Amounts } from './Amounts'
import { change, oneSidedNote, unclearLine } from './story'

/** 검토서의 결론. 매출이 얼마나 달라졌는지 막대로 견준다. */
export function Effect({ result }: { result: ResultItem }) {
  // 분명하지 않은 숫자를 크게 쓰면 늘거나 줄었다고 읽힌다.
  const clear = result.status === '공개'
  return (
    <div className="effect">
      <p className="effect-size">
        카드 매출 추정치 · 축제가 없었을 때보다{' '}
        <strong data-unclear={!clear || undefined}>{clear ? change(result.lift_pct) : '늘었는지 줄었는지 알 수 없습니다'}</strong>
      </p>
      <p className="effect-line">
        {!clear && unclearLine(result.lift_pct)}
        <span>
          추정 범위 <b className="text-accent">{interval(result.lift_low, result.lift_high)}</b> (90% 구간)
        </span>
        {oneSidedNote(result) && <span>{oneSidedNote(result)}</span>}
      </p>
      <Amounts result={result} />
      <p className="note">
        막대 길이는 금액이 아니라 비율입니다. 축제&nbsp;전&nbsp;7일은 하루 평균 매출로 견줬습니다.
      </p>
    </div>
  )
}
