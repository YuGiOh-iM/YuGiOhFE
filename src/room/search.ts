import type { FestivalItem } from '../api/client'

export type FestivalGroup = { name: string; city: string; years: number[]; latest: FestivalItem }

/** 해가 달라도 같은 축제를 가리키는 이름 */
export const groupKey = ({ city, name }: { city: string; name: string }) => `${city} ${name}`

const flat = (text: string) => text.replace(/\s/g, '').toLowerCase()

const INITIALS = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
// 자판으로 ㄱ과 ㅅ을 이어 치면 ㄳ 한 글자로 합쳐지므로 다시 나눈다.
const JOINED: Record<string, string> = { ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' }

/** 한글 한 글자의 초성. 한글이 아니면 undefined. */
const initial = (char: string) => INITIALS[Math.floor((char.charCodeAt(0) - 0xac00) / 588)]

/** 찾는 말의 글자가 초성이면 초성끼리, 아니면 글자끼리 견준다. '수원ㅎㅅ'처럼 섞어 써도 된다. */
function includes(text: string, query: string) {
  const wanted = [...query].flatMap((char) => [...(JOINED[char] ?? char)])
  const chars = [...text]
  return chars.some(
    (_, from) =>
      from + wanted.length <= chars.length &&
      wanted.every((char, i) => chars[from + i] === char || (INITIALS.includes(char) && initial(chars[from + i]!) === char)),
  )
}

/** 띄어쓰기를 무시하고 시 이름과 축제 이름에서 찾는다. 초성만 써도 찾는다. */
export const matches = (item: FestivalItem, city: string, query: string) =>
  (!city || item.city === city) && includes(flat(`${item.city}시${item.name}`), flat(query))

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

/** 같은 축제가 열린 해. 거른 해가 있으면 몇 번 열렸는지도 `count`에 적는다. */
export function held(years: number[]) {
  const [first = 0] = years
  const last = years.at(-1) ?? first
  return {
    span: first === last ? `${first}년` : `${first}~${last}년`,
    count: last - first + 1 > years.length ? ` 중 ${years.length}번` : '',
  }
}
