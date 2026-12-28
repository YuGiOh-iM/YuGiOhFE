import type { FestivalItem } from '../api/client'
import { StatusBadge } from '../components'
import { interval, pct } from '../format'
import { whyNotJudged } from '../options'
import { LiftPlot } from '../plan/LiftPlot'
import { isEstimated } from '../plan/scale'

/** 표 한 줄의 효과 세 칸: 그림, 숫자, 판정 */
type Props = { item: FestivalItem; position: (value: number) => number; rangeOnlyWhenUnclear?: boolean }

export const LiftCells = ({ item, position, rangeOnlyWhenUnclear }: Props) => (
  <>
    {isEstimated(item) ? (
      rangeOnlyWhenUnclear && item.status !== '공개' ? (
        <td className="lift" colSpan={2}>90% 구간 {interval(item.lift_low, item.lift_high)}</td>
      ) : (
        <>
          <td className="plot">
            <LiftPlot value={item} position={position} status={item.status} />
          </td>
          <td className="lift">
            <b>{pct(item.lift_pct)}</b>{' '}
            <small>{interval(item.lift_low, item.lift_high)}</small>
          </td>
        </>
      )
    ) : (
      <td colSpan={2} className="none">
        {whyNotJudged(item.status)}
      </td>
    )}
    <td>
      <StatusBadge status={item.status} lift={item.lift_pct} />
    </td>
  </>
)

export const LiftHeads = ({ category = '' }: { category?: string }) => (
  <>
    <th colSpan={2}>축제가 없었을 때보다 {category && `${category} `}매출이 (90% 구간)</th>
    <th>판정</th>
  </>
)
