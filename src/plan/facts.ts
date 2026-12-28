import type { CompositionItem, FestivalItem } from '../api/client'
import { budget, pct, pctPoint } from '../format'
import { budgetSpread, hasBudget } from './budgets'
import { isEstimated } from './scale'

type Source = {
  /** 처음에 고른 지난 축제와 그때의 매출 구성비 */
  past?: FestivalItem
  composition: CompositionItem[]
  similar: FestivalItem[]
  picked: FestivalItem[]
}

const SMALL = 0.01
const titled = ({ name, year }: FestivalItem) => `${name} ${year}`

/** 그 종류에서 비중이 가장 커진 것과 작아진 것. 1%p가 안 되면 적지 않는다. */
function changes(composition: CompositionItem[], kind: string) {
  const rows = composition
    .filter((row) => row.kind === kind)
    .map(({ label, before, during }) => ({ label, change: during - before }))
    .sort((a, b) => b.change - a.change)
  const [top, bottom] = [rows[0], rows.at(-1)]
  const parts = [
    top && top.change >= SMALL && `${top.label} 비중이 가장 커짐(${pctPoint(top.change)})`,
    bottom && bottom.change <= -SMALL && `${bottom.label} 비중이 가장 작아짐(${pctPoint(bottom.change)})`,
  ].filter(Boolean)
  return parts.length ? [`지난 축제 때 ${kind}: ${parts.join(', ')}`] : []
}

function effect(item: FestivalItem) {
  if (!isEstimated(item)) return '매출 효과를 판정하지 않음'
  if (item.status === '효과 불분명') return '매출이 늘었는지 줄었는지 뚜렷하지 않음'
  return `매출이 ${item.lift_pct < 0 ? '줄어든' : '늘어난'} 것으로 추정(${pct(item.lift_pct)})`
}

/** 앞 단계에서 본 근거를 기획 메모의 칸마다 옮겨 적을 문장으로 만든다. 무엇을 하라고 권하지 않는다. */
export function memoFacts({ past, composition, similar, picked }: Source) {
  const spent = similar.filter(hasBudget)
  const middle = budgetSpread(spent.map((item) => item.budget_mwon))?.middle
  const known = picked.filter(hasBudget)
  return {
    name: past ? [`${past.year + 1} ${past.name}`] : [],
    goal: [],
    budget: [
      ...(past && hasBudget(past) ? [`${titled(past)} 결산: ${budget(past.budget_mwon)}`] : []),
      ...(middle ? [`비슷한 지난 축제 ${spent.length}건 가운데 절반: ${budget(middle.from)} ~ ${budget(middle.to)}`] : []),
      ...(known.length ? [`참고한 축제: ${known.map((item) => `${titled(item)} ${budget(item.budget_mwon)}`).join(', ')}`] : []),
    ],
    change: [...changes(composition, '시간대'), ...changes(composition, '업종')],
    conclusion: [...(past ? [past] : []), ...picked].map((item) => `${titled(item)}: ${effect(item)}`),
  }
}
