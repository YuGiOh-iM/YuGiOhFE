import type { FestivalItem } from '../api/client'
import { isEstimated } from '../plan/scale'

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
  latest: FestivalItem
  /** 결산을 공시한 바로 앞 해와의 차이(백만 원) */
  change: { year: number; mwon: number } | null
}

/** 같은 축제를 한 줄로 묶고, 최근 결산이 큰 축제부터 놓는다. 효과의 순위가 아니다. */
export function festivalRows(items: FestivalItem[]): FestivalRow[] {
  return [...Map.groupBy(items, (item) => `${item.city} ${item.name}`).values()]
    .map((group) => {
      const years = group.toSorted((a, b) => a.start.localeCompare(b.start))
      const latest = years.at(-1)!
      return { name: latest.name, city: latest.city, years, latest, change: changeFrom(years.slice(0, -1), latest) }
    })
    .sort((a, b) => (b.latest.budget_mwon ?? -1) - (a.latest.budget_mwon ?? -1) || a.name.localeCompare(b.name, 'ko'))
}

/** 축제마다 가장 최근 해만 세어 요약한다. */
export function summarize(rows: FestivalRow[]) {
  const latest = rows.map((row) => row.latest)
  const known = latest.flatMap((item) => (item.budget_mwon === null ? [] : [item.budget_mwon]))
  const estimated = latest.filter(isEstimated)
  const confirmed = estimated.filter((item) => item.status === '공개')
  return {
    count: rows.length,
    total: known.length > 0 ? known.reduce((sum, value) => sum + value, 0) : null,
    unknown: latest.length - known.length,
    up: confirmed.filter((item) => item.lift_pct > 0).length,
    down: confirmed.filter((item) => item.lift_pct <= 0).length,
    unclear: estimated.length - confirmed.length,
    unjudged: latest.length - estimated.length,
  }
}
