import type { CSSProperties } from 'react'
import type { Status } from '../api/client'
import { amounts, gap } from './story'

type Props = {
  /** `naive_pct`가 없으면 축제 전 7일 줄을 빼고 그린다. */
  result: { naive_pct?: number; lift_pct: number; status: Status | null }
  /** 여러 축제를 같은 길이 기준으로 그릴 때 가장 긴 값 */
  longest?: number
}

/**
 * 축제 전 7일, 축제가 없었다면, 실제 매출을 같은 길이 기준의 막대 세 개로 견준다.
 * 늘어난 몫은 칠하고 모자란 몫은 빈칸으로 둔다. 판정이 분명하지 않으면 그 몫을 빗금으로 그린다.
 */
export function Amounts({ result, longest }: Props) {
  const { before, without, real } = amounts(result)
  const full = longest ?? Math.max(before ?? 0, without, real)
  /** 막대 전체 길이. 숫자는 막대가 끝나는 자리에 바로 붙는다. */
  const row = (value: number) => ({ '--len': value / full }) as CSSProperties
  return (
    <dl className="amounts" data-clear={result.status === '공개' || undefined}>
      {before !== null && (
        <div data-row="before" style={row(before)}>
          <dt>축제 전 7일</dt>
          <dd className="amounts-bar" aria-hidden="true">
            <i />
          </dd>
          <dd>{gap(before)}</dd>
        </div>
      )}
      <div data-row="without" style={row(without)}>
        <dt>축제가 없었다면</dt>
        <dd className="amounts-bar" aria-hidden="true">
          <i />
        </dd>
        <dd>기준</dd>
      </div>
      <div data-row="real" style={row(Math.max(without, real))}>
        <dt>실제 매출</dt>
        <dd className="amounts-bar" aria-hidden="true">
          <i style={{ flexGrow: Math.min(without, real) }} />
          <i data-gap={real < without ? 'less' : 'more'} style={{ flexGrow: Math.abs(real - without) }} />
        </dd>
        <dd>{gap(real)}</dd>
      </div>
    </dl>
  )
}
