import type { FestivalDetail, FestivalItem } from '../api/client'
import { budget, expectedChance } from '../format'
import { statusLabel, verdict } from '../options'
import type { LiftRow } from '../plan/LiftRows'
import { isEstimated, type Estimated } from '../plan/scale'
import { dependsOnMethod } from '../sheet/checks'
import { overlapText } from '../sheet/overlap'
import { MEANING, nearbyRows } from '../sheet/nearby-rows'

/** 이 자료로 어디까지 답할 수 있는지 */
export type Basis = 'known' | 'partly' | 'unknown'

/** 근거를 그릴 값. 그림에 숫자도 적으므로 같은 숫자를 `evidence`에 되풀이하지 않는다. */
export type Chart =
  | { kind: 'lift'; rows: LiftRow[] }
  /** 우연히 그만큼 달라진 비율 */
  | { kind: 'chance'; ratio: number }
  /** 매출에서 차지한 비중 */
  | { kind: 'share'; rows: { name: string; ratio: number }[] }

export type Question = {
  basis: Basis
  question: string
  /** 회의에서 그대로 읽을 수 있는 답 */
  answer: string
  chart?: Chart
  evidence: string[]
  /** 이 자료로 답할 수 없는 부분을 채우려면 따로 준비할 것 */
  prepare?: string
}

type Source = {
  detail: FestivalDetail
  /** 같은 축제의 모든 해. 오래된 해부터 */
  years: FestivalItem[]
  /** 효과가 없어도 우연히 증가나 감소로 판정될 수 있는 건수와 분석한 건수 */
  chance?: { expected: number; analyzed: number }
}

const size = (ratio: number) => `${Math.abs(ratio * 100).toFixed(1)}%`
const share = (ratio: number) => `${(ratio * 100).toFixed(1)}%`
const liftRow = (name: string, item: Pick<Estimated, 'status' | 'lift_pct' | 'lift_low' | 'lift_high'>, note?: string): LiftRow => ({
  name,
  note,
  lift_pct: item.lift_pct,
  range: [item.lift_low, item.lift_high],
  status: item.status,
})
const yearRow = (item: FestivalItem & Estimated, note: string): LiftRow => ({ ...liftRow(`${item.year}년`, item, note), year: item.year })
const totalOf = ({ results }: FestivalDetail) => results.find(({ category }) => category === '전체')

/**
 * 축제 하나를 두고 시의원이 물을 만한 질문과 답.
 * 결과에 있는 값으로만 답하고, 없는 것은 지어내지 않고 모른다고 쓴다.
 */
export function questionsFor(source: Source): Question[] {
  return [
    effect(source),
    beforeAfter(source),
    byChance(source),
    holiday(source),
    weather(source),
    otherEvents(source),
    benefits(source),
    alreadyChanging(source),
    neighbours(source),
    otherYears(source),
    moreBudget(source),
    categories(source),
    worthIt(source),
    visitors,
    residents,
  ].filter((item) => item !== null)
}

function effect({ detail }: Source): Question {
  const { festival, overlaps } = detail
  const total = totalOf(detail)
  const question = '이 축제를 열었을 때 지역 카드 매출은 어떻게 달라졌습니까?'
  if (!total || (festival.status !== '공개' && festival.status !== '효과 불분명')) {
    return {
      basis: 'unknown',
      question,
      answer: verdict(festival.status, festival.lift_pct),
      evidence: festival.status_reason ? [`사유: ${festival.status_reason}`] : [],
      prepare: '방문객 조사나 상인 설문처럼 카드 매출이 아닌 성과 자료',
    }
  }
  const chart: Chart = { kind: 'lift', rows: [liftRow('축제가 없었을 때와 비교', total)] }
  const evidence = overlaps.filter(({ kind }) => kind === '데이터 기간').map(({ note }) => note)
  if (festival.status === '효과 불분명') {
    return {
      basis: 'partly',
      question,
      answer: '매출이 늘었다고도 줄었다고도 말하기 어렵습니다. 효과가 없었다는 뜻은 아닙니다.',
      chart,
      evidence: [
        ...evidence,
        // 0%에 걸치는 것은 그래프에서 보인다. 걸치지 않는데도 불분명한 까닭만 적는다.
        ...(total.lift_low <= 0 && total.lift_high >= 0 ? [] : ['구간이 한쪽으로 치우쳤지만 판정 기준을 모두 넘지는 못했습니다.']),
      ],
    }
  }
  const unsure = dependsOnMethod(detail)
  return {
    basis: unsure ? 'partly' : 'known',
    question,
    answer:
      `축제가 없었을 때보다 지역 카드 매출이 ${size(total.lift_pct)} ${total.lift_pct < 0 ? '줄어든' : '늘어난'} 것으로 추정됩니다.` +
      (unsure ? ' 다만 다른 계산 방법으로는 같은 판정이 나오지 않아 단정할 수는 없습니다.' : ''),
    chart,
    evidence,
  }
}

function beforeAfter({ detail }: Source): Question | null {
  const total = totalOf(detail)
  if (!total) return null
  const change = size(total.naive_pct) === '0.0%' ? '비슷했다' : `${size(total.naive_pct)} ${total.naive_pct < 0 ? '줄었다' : '늘었다'}`
  return {
    basis: 'known',
    question: `축제 전 7일보다 매출이 ${change}는 숫자를 그대로 써도 됩니까?`,
    answer: '그대로 쓰면 안 됩니다. 요일과 연휴처럼 축제가 아닌 이유로 달라진 매출이 섞일 수 있습니다.',
    chart: {
      kind: 'lift',
      rows: [{ name: '축제 전 7일 평균과 비교', lift_pct: total.naive_pct }, liftRow('축제가 없었을 때와 비교', total)],
    },
    evidence: [],
  }
}

function byChance({ detail, chance }: Source): Question | null {
  const total = totalOf(detail)
  if (detail.festival.status !== '공개' || !total || total.p_value === null) return null
  return {
    basis: 'known',
    question: `매출이 ${total.lift_pct < 0 ? '줄어든' : '늘어난'} 것은 우연 아닙니까?`,
    answer: '축제가 없던 동에서는 이만한 차이가 드물었습니다. 그래도 우연일 가능성이 아예 없지는 않습니다.',
    chart: { kind: 'chance', ratio: total.p_value },
    evidence: [
      `축제가 없던 다른 동을 같은 방법으로 계산했을 때 이만큼 ${total.lift_pct < 0 ? '줄어든' : '늘어난'} 경우는 ${share(total.p_value)}입니다.`,
      ...(chance ? [expectedChance(chance.expected, chance.analyzed)] : []),
    ],
  }
}

function holiday({ detail }: Source): Question | null {
  const names = detail.festival.holiday_overlap
  if (!totalOf(detail) || names.length === 0) return null
  return {
    basis: 'partly',
    question: '연휴의 영향이 섞인 것 아닙니까?',
    answer:
      '예측할 때 요일과 공휴일을 함께 넣어, 공휴일이면 보통 달라지는 만큼은 빼고 견줬습니다. 다만 이번 연휴만의 영향까지 모두 걸러졌다고 할 수는 없습니다.',
    evidence: [`겹친 공휴일: ${names.join(', ')}`],
  }
}

const overlapsOf = ({ overlaps }: FestivalDetail, ...kinds: string[]) => overlaps.filter(({ kind }) => kinds.includes(kind))

function weather({ detail }: Source): Question | null {
  const found = overlapsOf(detail, '강한 비', '기상특보')
  if (!totalOf(detail) || found.length === 0) return null
  return {
    basis: 'partly',
    question: '날씨의 영향이 섞인 것 아닙니까?',
    answer:
      '예측할 때 기온과 비를 함께 넣어, 날씨에 따라 보통 달라지는 만큼은 빼고 견줬습니다. 다만 날씨 때문에 축제 손님이 얼마나 줄었는지는 따로 재지 않았습니다.',
    evidence: found.map(overlapText),
  }
}

function otherEvents({ detail }: Source): Question | null {
  const events = overlapsOf(detail, '콘서트', '스포츠 경기')
  // event_id는 `시-축제 이름-연도`이다.
  const festivals = detail.festival.long_event_overlap.map((id) => id.split('-').slice(1, -1).join('-'))
  if (!totalOf(detail) || events.length + festivals.length === 0) return null
  return {
    basis: 'partly',
    question: '같은 때 열린 다른 행사의 영향이 섞인 것 아닙니까?',
    answer: [
      '섞였을 수 있습니다.',
      events.length > 0 && `${[...new Set(events.map(({ kind }) => kind))].join(', ')}의 몫은 따로 떼어 내지 못했습니다.`,
      festivals.length > 0 && '오래 열린 축제가 있었다는 점은 예측에 넣었지만 두 축제의 몫을 정확히 나누지는 못합니다.',
    ]
      .filter(Boolean)
      .join(' '),
    evidence: [...festivals.map((name) => `오래 열린 축제: ${name}`), ...events.map(overlapText)],
    prepare: '겹친 행사의 관객 수와 행사장 위치',
  }
}

function benefits({ detail }: Source): Question | null {
  const coupon = overlapsOf(detail, '소비쿠폰')
  const localPay = overlapsOf(detail, '지역화폐 혜택')
  if (!totalOf(detail) || coupon.length + localPay.length === 0) return null
  return {
    basis: 'partly',
    question: `${[coupon.length > 0 && '소비쿠폰', localPay.length > 0 && '지역화폐 혜택'].filter(Boolean).join('이나 ')}의 영향이 섞인 것 아닙니까?`,
    answer: [
      coupon.length > 0 && '소비쿠폰을 쓰던 기간이라는 점은 예측에 넣었지만, 영향이 모두 걸러졌다고 할 수는 없습니다.',
      localPay.length > 0 && '지역화폐 혜택은 예측에 넣지 않아 그 영향이 섞였을 수 있습니다.',
    ]
      .filter(Boolean)
      .join(' '),
    evidence: [...coupon, ...localPay].map(overlapText),
    prepare: localPay.length > 0 ? '축제 기간의 지역화폐 혜택률과 사용액' : undefined,
  }
}

function alreadyChanging({ detail }: Source): Question | null {
  const found = overlapsOf(detail, '개최 동 매출 급변')
  if (!totalOf(detail) || found.length === 0) return null
  return {
    basis: 'partly',
    question: '축제와 상관없이 그 동네 매출이 바뀌고 있던 것 아닙니까?',
    answer: '그럴 수 있습니다. 이 동네는 축제와 무관하게 매출이 크게 바뀐 기간이 있어, 그 영향이 섞였을 수 있습니다.',
    evidence: found.map(overlapText),
    prepare: '그 무렵 새로 열거나 닫은 큰 매장, 입주, 공사 기록',
  }
}

function neighbours({ detail }: Source): Question | null {
  const { nearby } = detail
  const total = totalOf(detail)
  if (!total) return null
  const question = '옆 동네 손님을 데려온 것뿐 아닙니까?'
  if (!nearby) {
    return {
      basis: 'unknown',
      question,
      answer: '옆 동네 매출의 변화를 계산하지 못해 답할 수 없습니다.',
      evidence: [],
      prepare: '방문객이 어디에서 왔는지 물은 현장 설문',
    }
  }
  return {
    basis: nearby.verdict === '늘었다' ? 'known' : 'partly',
    question,
    answer: MEANING[nearby.verdict],
    chart: { kind: 'lift', rows: nearbyRows(nearby, total) },
    evidence: [],
  }
}

function otherYears({ years }: Source): Question | null {
  const judged = years.filter(isEstimated)
  if (judged.length < 2) return null
  const confirmed = judged.filter(({ status }) => status === '공개')
  const down = confirmed.filter(({ lift_pct }) => lift_pct < 0).length
  const up = confirmed.length - down
  const unclear = judged.length - confirmed.length
  const parts = [
    up > 0 && `${up}개 해는 늘어난 것으로`,
    down > 0 && `${down}개 해는 줄어든 것으로`,
  ].filter(Boolean)
  return {
    basis: confirmed.length > 0 ? 'known' : 'partly',
    question: '해마다 효과가 있었습니까?',
    answer:
      confirmed.length === 0
        ? `판정한 ${judged.length}개 해 모두 늘었는지 줄었는지 뚜렷하지 않았습니다.`
        : `판정한 ${judged.length}개 해 가운데 ${parts.join(', ')} 추정됩니다.${unclear > 0 ? ` 나머지 ${unclear}개 해는 뚜렷하지 않았습니다.` : ''}`,
    chart: { kind: 'lift', rows: judged.map((item) => yearRow(item, statusLabel(item.status, item.lift_pct))) },
    // 목록에는 방법에 따라 판정이 달라지는지가 없어, 해마다의 검토서를 보게 한다.
    evidence:
      confirmed.length > 0 ? ['계산 방법에 따라 판정이 달라지는 해가 있을 수 있으니 해마다의 검토서도 확인하세요.'] : [],
  }
}

function moreBudget({ detail: { festival }, years }: Source): Question | null {
  const last = years.filter(isEstimated).findLast((item) => item.start < festival.start && item.budget_mwon !== null)
  if (!last || !isEstimated(festival) || festival.budget_mwon === null) return null
  const change = festival.budget_mwon - last.budget_mwon!
  const amount = budget(Math.abs(change))
  const overlapping = festival.lift_low <= last.lift_high && last.lift_low <= festival.lift_high
  return {
    basis: 'partly',
    question:
      amount === '0.0억 원'
        ? `결산이 ${last.year}년과 비슷한데 효과는 달라졌습니까?`
        : `결산이 ${last.year}년보다 ${amount} ${change > 0 ? '늘었는데 효과도 커졌습니까' : '줄었는데 효과도 작아졌습니까'}?`,
    answer: overlapping
      ? '효과가 달라졌다고 말하기 어렵습니다. 두 해의 90% 구간이 서로 겹칩니다.'
      : '두 해의 추정은 서로 다르지만, 예산 때문에 달라졌다고 할 수는 없습니다.',
    chart: { kind: 'lift', rows: [last, festival].map((item) => yearRow(item, `결산 ${budget(item.budget_mwon)}`)) },
    evidence: [],
    prepare: '두 해의 예산 항목별 차이',
  }
}

function categories({ detail }: Source): Question {
  const question = '어느 업종이 덕을 봤습니까?'
  const judged = detail.results.filter(({ category }) => category !== '전체')
  if (judged.length > 0) {
    const named = (kind: string) =>
      judged.filter(({ status, lift_pct }) => statusLabel(status, lift_pct) === kind).map(({ category }) => category).join(', ')
    const [up, down, unclear] = ['증가 추정', '감소 추정', '효과 불분명'].map(named)
    return {
      basis: up || down ? 'known' : 'partly',
      question,
      answer: [
        up && `${up} 업종의 매출은 축제가 없었을 때보다 늘어난 것으로 추정됩니다.`,
        down && `${down} 업종의 매출은 축제가 없었을 때보다 줄어든 것으로 추정됩니다.`,
        unclear && `${unclear} 업종은 매출이 늘었는지 줄었는지 가리기 어렵습니다.`,
        '다른 업종의 효과는 계산하지 않았습니다.',
      ].filter(Boolean).join(' '),
      chart: { kind: 'lift', rows: judged.map((item) => liftRow(item.category, item, statusLabel(item.status, item.lift_pct))) },
      evidence: [],
    }
  }
  const rows = detail.composition.filter(({ kind }) => kind === '업종')
  const prepare = '행사장 주변 상인 설문이나 업종별 매출 자료'
  if (rows.length === 0) {
    return { basis: 'unknown', question, answer: '업종별 효과는 계산하지 않아 답할 수 없습니다.', evidence: [], prepare }
  }
  const top = rows.reduce((best, row) => (row.during - row.before > best.during - best.before ? row : best))
  return {
    basis: 'partly',
    question,
    answer:
      '업종별 효과는 계산하지 않았습니다. ' +
      (top.during - top.before < 0.01
        ? '축제 기간의 업종별 비중은 평소와 비슷했습니다.'
        : `다만 축제 기간에는 ‘${top.label}’ 매출의 비중이 가장 크게 늘었습니다.`),
    chart: {
      kind: 'share',
      rows: [
        { name: '축제 전 같은 요일', ratio: top.before },
        { name: '축제 기간', ratio: top.during },
      ],
    },
    evidence: [`전체 매출에서 ‘${top.label}’ 매출이 차지한 비중입니다. 효과를 추정한 값이 아닙니다.`],
    prepare,
  }
}

function worthIt({ detail: { festival } }: Source): Question {
  return {
    basis: 'unknown',
    question: '들인 돈보다 더 벌었습니까?',
    answer:
      festival.budget_mwon === null
        ? '공시된 결산이 없고 매출도 비율로만 다루어 답할 수 없습니다.'
        : `결산은 ${budget(festival.budget_mwon)}이지만, 매출은 금액이 아닌 비율로만 다루어 답할 수 없습니다.`,
    evidence: ['매출이 늘어도 그만큼 상인의 이익이나 시의 수입이 늘었다는 뜻은 아닙니다.'],
    prepare: `${festival.budget_mwon === null ? '축제 결산서, ' : ''}입점 상인의 매출, 시가 거둔 참가비와 임대료`,
  }
}

const visitors: Question = {
  basis: 'unknown',
  question: '방문객은 몇 명이었습니까?',
  answer: '이 자료에는 방문객 수가 없습니다.',
  evidence: [],
  prepare: '시가 집계한 방문객 수와 세는 방법',
}

const residents: Question = {
  basis: 'unknown',
  question: '주민들은 만족했습니까?',
  answer: '카드 매출로는 주민이 만족했는지, 불편했는지 알 수 없습니다.',
  evidence: [],
  prepare: '주민 만족도 조사, 교통과 소음 민원 기록',
}

export const GROUPS = [
  { basis: 'known', short: '바로 답하기', title: '바로 답할 수 있는 질문', guide: '카드 매출 분석으로 답할 수 있는 질문입니다. 추정 범위와 근거를 함께 확인하세요.' },
  { basis: 'partly', short: '일부만 답하기', title: '일부만 답할 수 있는 질문', guide: '분석 결과가 있지만 분명하지 않습니다. 아는 만큼만 답하세요.' },
  { basis: 'unknown', short: '자료 준비하기', title: '자료를 더 준비해야 하는 질문', guide: '우리 분석에는 답이 없습니다. 적어 둔 자료를 회의 전에 챙기세요.' },
] as const satisfies readonly { basis: Basis; short: string; title: string; guide: string }[]
