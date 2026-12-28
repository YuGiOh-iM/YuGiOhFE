import { interval } from '../format'
import { bar } from './errors'

/** 가운데 선이 실제 매출과 딱 맞은 자리다. 막대가 짧을수록 정확하다. */
export function ErrorBar({ order, range, limit }: { order: number; range: { low: number; high: number }; limit: number }) {
  return (
    <>
      <span className="error-bar" data-model={order} aria-hidden="true">
        <i style={bar(range, limit)} />
        <s />
      </span>
      <span className="error-range">{interval(range.low, range.high)}</span>
    </>
  )
}
