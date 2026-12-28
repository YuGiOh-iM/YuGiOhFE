import type { Status } from '../api/client'
import { amounts, won } from './story'

type Props = {
  /** `naive_pct`가 없으면 직전 7일 줄을 빼고 그린다. */
  result: { naive_pct?: number; lift_pct: number; status: Status | null }
  /** 여러 축제를 같은 길이 기준으로 그릴 때 가장 긴 값(만 원) */
  longest?: number
}

/**
 * 직전 7일, 축제가 없었다면, 실제 매출을 같은 길이 기준의 막대 세 개로 견준다.
 * 늘어난 몫은 칠하고 모자란 몫은 빈칸으로 둔다. 판정이 분명하지 않으면 그 몫을 빗금으로 그린다.
 */
export function Amounts({ result, longest }: Props) {
  const { before, without, real } = amounts(result)
  const full = longest ?? Math.max(before ?? 0, without, real)
  const width = (value: number) => ({ width: `${(value / full) * 100}%` })
  return (
    <dl className="amounts" data-clear={result.status === '공개' || undefined}>
      {before !== null && (
        <div data-row="before">
          <dt>직전 7일</dt>
          <dd className="amounts-bar" aria-hidden="true">
            <i style={width(before)} />
          </dd>
          <dd>{won(before)}</dd>
        </div>
      )}
      <div data-row="without">
        <dt>축제가 없었다면</dt>
        <dd className="amounts-bar" aria-hidden="true">
          <i style={width(without)} />
        </dd>
        <dd>{won(without)}</dd>
      </div>
      <div data-row="real">
        <dt>실제 매출</dt>
        <dd className="amounts-bar" aria-hidden="true">
          <i style={width(Math.min(without, real))} />
          <i data-gap={real < without ? 'less' : 'more'} style={width(Math.abs(real - without))} />
        </dd>
        <dd>{won(real)}</dd>
      </div>
    </dl>
  )
}
