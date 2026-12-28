import type { FestivalItem } from '../api/client'
import { isEstimated } from '../plan/scale'

export type BudgetPeriod = 'latest' | 'all' | number

/** 전체 매출의 기존 보관 키를 유지하고, 고른 업종은 별도의 의견으로 저장한다. */
export function budgetOpinionKey(city: string, period: BudgetPeriod, category: string) {
  const scope = `비교표-${city || '전체'}${period === 'latest' ? '' : `-${period}`}`
  return category ? `${scope}-${category}` : scope
}

export function budgetPeriod(value: string | null): BudgetPeriod {
  if (value === 'all') return value
  return value && /^\d{4}$/.test(value) ? Number(value) : 'latest'
}

export function periodLabel(period: BudgetPeriod) {
  if (period === 'latest') return '축제마다 가장 최근 해'
  if (period === 'all') return '모든 해'
  return `${period}년`
}

/** 결산을 공시한 바로 앞 해와의 차이. 견줄 해가 없으면 null. */
export function changeFrom(before: FestivalItem[], item: FestivalItem) {
  const last = before.findLast((other) => other.budget_mwon !== null)
  return item.budget_mwon !== null && last ? { year: last.year, mwon: item.budget_mwon - last.budget_mwon! } : null
}

export type FestivalRow = {
  name: string
  city: string
  /** 오래된 해부터 */
  years: FestivalItem[]
  item: FestivalItem
  /** 결산을 공시한 바로 앞 해와의 차이(백만 원) */
  change: { year: number; mwon: number } | null
}

/** 고른 해만 보여 주되, 이전 결산은 해당 축제의 전체 기록에서 찾는다. */
export function festivalRows(items: FestivalItem[], period: BudgetPeriod = 'latest'): FestivalRow[] {
  return [...Map.groupBy(items, (item) => `${item.city} ${item.name}`).values()]
    .flatMap((group) => {
      const years = group.toSorted((a, b) => a.start.localeCompare(b.start))
      const shown = period === 'latest' ? years.slice(-1) : years.filter((item) => period === 'all' || item.year === period)
      return shown.map((item) => ({
        name: item.name,
        city: item.city,
        years,
        item,
        change: changeFrom(years.slice(0, years.indexOf(item)), item),
      }))
    })
    .sort((a, b) => (b.item.budget_mwon ?? -1) - (a.item.budget_mwon ?? -1) || a.name.localeCompare(b.name, 'ko'))
}

/** 화면과 인쇄물에 표시하는 축제를 같은 기준으로 센다. */
export function summarize(rows: FestivalRow[]) {
  const items = rows.map((row) => row.item)
  const known = items.flatMap((item) => (item.budget_mwon === null ? [] : [item.budget_mwon]))
  const estimated = items.filter(isEstimated)
  const confirmed = estimated.filter((item) => item.status === '공개')
  return {
    count: rows.length,
    total: known.length > 0 ? known.reduce((sum, value) => sum + value, 0) : null,
    unknown: items.length - known.length,
    up: confirmed.filter((item) => item.lift_pct > 0).length,
    down: confirmed.filter((item) => item.lift_pct <= 0).length,
    unclear: estimated.length - confirmed.length,
    unjudged: items.length - estimated.length,
  }
}
