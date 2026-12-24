import type { DailyItem, ResultItem } from '../api/client'
import { pct, percent } from '../format'
import { dailyTicks } from './ticks'

const W = 720

/** 축제 전과 견준 값과 축제가 없었을 때와 견준 값을 같은 축에 놓는다. */
export function TwoWays({ result }: { result: ResultItem }) {
  const { naive_pct: before, lift_pct: lift, lift_low: low, lift_high: high } = result
  const min = Math.min(0, before, low)
  const max = Math.max(0, before, high)
  const x = (value: number) => 6 + ((value - min) / (max - min || 1)) * 308
  const bar = (value: number) => ({ x: Math.min(x(0), x(value)), width: Math.abs(x(value) - x(0)) })
  return (
    <svg className="paper-chart" viewBox="0 0 320 108">
      <text x={0} y={12}>축제 전과 비교하면</text>
      <text x={320} y={12} textAnchor="end" className="strong">{pct(before)}</text>
      <rect {...bar(before)} y={18} height={16} className="base" />
      <text x={0} y={55}>축제가 없었을 때와 비교하면</text>
      <text x={320} y={55} textAnchor="end" className="strong">{pct(lift)}</text>
      <rect {...bar(lift)} y={61} height={16} className={lift < 0 ? 'down' : 'effect'} />
      <path d={`M${x(low)} 86H${x(high)}M${x(low)} 82v8M${x(high)} 82v8`} className="range" />
      <path d={`M${x(0)} 16V36M${x(0)} 59V93`} className="zero" />
      <text x={x(0)} y={105} textAnchor={x(0) < 20 ? 'start' : x(0) > 300 ? 'end' : 'middle'} className="tick">0%</text>
    </svg>
  )
}

/** 날짜별 실제 매출과 예측. 화면 그래프는 화면 폭에 맞춰 그려져서 종이에는 따로 그린다. */
export function DailyPlot({ daily, start, end }: { daily: DailyItem[]; start: string; end: string }) {
  const top = 24
  const bottom = 108
  const step = (W - 44) / daily.length
  const x = (index: number) => 40 + step * (index + 0.5)
  const ticks = dailyTicks(daily)
  const first = ticks[0]!
  const y = (value: number) => bottom - ((value - first) / (ticks.at(-1)! - first)) * (bottom - top)
  const line = (key: 'actual' | 'predicted' | 'low' | 'high') => daily.map((item, i) => `${x(i)} ${y(item[key])}`)
  const during = daily.flatMap((item, i) => (item.date >= start && item.date <= end ? [i] : []))
  const every = Math.ceil(daily.length / 18)
  return (
    <svg className="paper-chart" viewBox={`0 0 ${W} 127`}>
      {during.length > 0 && (
        <>
          <rect x={x(during[0]!) - step / 2} y={top - 6} width={step * during.length} height={bottom - top + 6} className="during" />
          <text x={(x(during[0]!) + x(during.at(-1)!)) / 2} y={12} textAnchor="middle" className="strong">축제 기간</text>
        </>
      )}
      {ticks.map((tick) => (
        <g key={tick}>
          <path d={`M40 ${y(tick)}H${W - 4}`} className="grid" />
          <text x={34} y={y(tick) + 3.5} textAnchor="end" className="tick">{percent(tick)}</text>
        </g>
      ))}
      <polygon points={[...line('high'), ...line('low').reverse()].join(' ')} className="band" />
      <polyline points={line('predicted').join(' ')} className="predicted" />
      <polyline points={line('actual').join(' ')} className="actual" />
      {daily.map(
        (item, i) =>
          i % every === 0 && (
            <text key={item.date} x={x(i)} y={123} textAnchor="middle" className="tick">
              {item.date.slice(5).split('-').map(Number).join('/')}
            </text>
          ),
      )}
    </svg>
  )
}
