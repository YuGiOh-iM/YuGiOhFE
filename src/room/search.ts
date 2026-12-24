import type { FestivalItem } from '../api/client'

export type FestivalGroup = { name: string; city: string; years: number[]; latest: FestivalItem }

/** 해가 달라도 같은 축제를 가리키는 이름 */
export const groupKey = ({ city, name }: { city: string; name: string }) => `${city} ${name}`

const flat = (text: string) => text.replace(/\s/g, '').toLowerCase()

/** 띄어쓰기를 무시하고 시 이름과 축제 이름에서 찾는다. */
export const matches = (item: FestivalItem, city: string, query: string) =>
  (!city || item.city === city) && flat(`${item.city}시${item.name}`).includes(flat(query))

export const sameFestival = (items: FestivalItem[], item: FestivalItem) =>
  items
    .filter((other) => other.name === item.name && other.city === item.city)
    .sort((a, b) => a.start.localeCompare(b.start))

/** 같은 축제는 한 줄로 묶고 가장 최근 해를 대표로 쓴다. 효과가 공개된 축제가 먼저 온다. */
export function groupFestivals(items: FestivalItem[]): FestivalGroup[] {
  const groups = Map.groupBy(items, groupKey)
  return [...groups.values()]
    .map((group) => {
      const sorted = group.toSorted((a, b) => a.start.localeCompare(b.start))
      const latest = sorted.at(-1)!
      return { name: latest.name, city: latest.city, years: sorted.map((item) => item.year), latest }
    })
    .sort(
      (a, b) =>
        Number(b.latest.status === '공개') - Number(a.latest.status === '공개') ||
        a.city.localeCompare(b.city, 'ko') ||
        a.name.localeCompare(b.name, 'ko'),
    )
}
