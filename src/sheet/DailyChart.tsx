import { Area, CartesianGrid, ComposedChart, Line, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { DailyItem } from '../api/client'
import { day } from '../format'

type Props = { daily: DailyItem[]; start: string; end: string }

const eok = (won: number) => won / 1e8
const eokText = (won: number) => `${eok(won).toFixed(1)}억 원`
const short = (iso: string) => iso.slice(5).split('-').map(Number).join('/')

/** 실제 매출과 축제가 없었을 때의 예측을 날짜별로 겹쳐 본다. */
export default function DailyChart({ daily, start, end }: Props) {
  const rows = daily.map((item) => ({ ...item, range: [item.low, item.high] }))
  // 자료에 없는 날짜로는 축제 기간을 칠할 수 없어, 실제로 있는 날짜에서 양 끝을 찾는다.
  const during = daily.filter((item) => item.date >= start && item.date <= end)
  return (
    <figure className="daily">
      <ul className="chart-key" aria-hidden="true">
        <li data-key="actual">실제 매출</li>
        <li data-key="predicted">축제가 없었을 때의 예측</li>
        <li data-key="range">예측 90% 범위</li>
        <li data-key="during">축제 기간</li>
      </ul>
      <div className="daily-plot" aria-hidden="true">
        <ResponsiveContainer>
          <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            {during.length > 0 && (
              <ReferenceArea x1={during[0]!.date} x2={during.at(-1)!.date} fill="var(--gold)" fillOpacity={0.32} />
            )}
            <XAxis dataKey="date" scale="band" tickFormatter={short} tickLine={false} stroke="var(--muted)" fontSize={13} minTickGap={16} />
            <YAxis
              tickFormatter={(won: number) => `${Number(eok(won).toFixed(1))}억`}
              domain={['auto', 'auto']}
              width={52}
              axisLine={false}
              tickLine={false}
              stroke="var(--muted)"
              fontSize={13}
            />
            <Tooltip content={<DayTip />} cursor={{ stroke: 'var(--muted)' }} />
            <Area dataKey="range" fill="var(--grey)" fillOpacity={0.22} stroke="none" activeDot={false} isAnimationActive={false} />
            <Line dataKey="predicted" stroke="var(--grey)" strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
            <Line dataKey="actual" stroke="var(--green)" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <details className="daily-table">
        <summary>숫자로 보기</summary>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>날짜</th>
                <th>실제 매출</th>
                <th>축제가 없었을 때의 예측</th>
                <th>예측 90% 범위</th>
              </tr>
            </thead>
            <tbody>
              {daily.map((item) => (
                <tr key={item.date}>
                  <td>
                    {day(item.date)}
                    {during.includes(item) && ' (축제)'}
                  </td>
                  <td>{eokText(item.actual)}</td>
                  <td>{eokText(item.predicted)}</td>
                  <td>
                    {eokText(item.low)} ~ {eokText(item.high)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  )
}

function DayTip({ active, payload }: { active?: boolean; payload?: readonly { payload: DailyItem }[] }) {
  const item = active && payload?.[0]?.payload
  if (!item) return null
  return (
    <div className="day-tip">
      <b>{day(item.date)}</b>
      <span>실제 {eokText(item.actual)}</span>
      <span>예측 {eokText(item.predicted)}</span>
      <span>
        범위 {eokText(item.low)} ~ {eokText(item.high)}
      </span>
    </div>
  )
}
