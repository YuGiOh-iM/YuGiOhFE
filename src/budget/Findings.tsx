import { YearLabel } from '../components'
import { Link } from 'react-router'
import { Ornament } from '../decor/Ornament'
import { festivalPath } from '../FestivalTable'
import { budget, expectedChance, interval, pct } from '../format'
import { PHOTOS, thumbSrc } from '../photo/photos'
import { isEstimated } from '../plan/scale'
import { type BudgetPeriod, type FestivalRow, periodLabel, type summarize } from './compare'

type Props = {
  rows: FestivalRow[]
  sum: ReturnType<typeof summarize>
  city: string
  period: BudgetPeriod
  chance: number | undefined
  /** 고른 업종. 비어 있으면 전체 매출이다. */
  category: string
  budgetSearch: string
}

/** 비교 범위와 결산·판정의 요약을 비교 목록 위에 둔다. */
export function Findings({ rows, sum, city, period, chance, category, budgetSearch }: Props) {
  const sales = category ? `${category} 업종 매출` : '카드 매출'
  const up = rows.map((row) => row.item).filter(isEstimated).filter((item) => item.status === '공개' && item.lift_pct > 0)
  const others = [
    sum.down > 0 && `감소 추정 ${sum.down}개`,
    sum.unclear > 0 && `효과 불분명 ${sum.unclear}개`,
    sum.unjudged > 0 && `판정 안 함 ${sum.unjudged}개`,
  ].filter(Boolean)

  return (
    <div className="findings budget-findings" aria-live="polite">
      <p className="findings-scope">
        {city ? `${city}시` : '전체 시'} · {periodLabel(period)} · 축제 {sum.count}개{period === 'all' && ' (해마다 따로 셈)'}
      </p>
      <p className="findings-main">
        {sales} 증가 추정 <strong>{sum.up}개</strong>
      </p>
      {others.length > 0 && <p>{others.join(' · ')}</p>}
      <p>
        {sum.total === null ? '결산이 공개된 축제가 없습니다.' : (
          <>결산이 공개된 축제 {sum.count - sum.unknown}개의 결산을 더하면 <b>{budget(sum.total).replace(' ', '\u00a0')}</b>입니다.</>
        )}
        {sum.unclear > 0 && ' 효과 불분명은 늘었는지 줄었는지 판단하기 어렵다는 뜻입니다.'}
      </p>
      {up.length > 0 && (
        <ul>
          {up.slice(0, 5).map((item) => (
            <li key={item.event_id}>
              <Link to={festivalPath(item.event_id)} state={{ budgetSearch }}>
                <span className="findings-photo">
                  {PHOTOS[item.name] ? <img src={thumbSrc(PHOTOS[item.name]!)} alt="" /> : <Ornament date={item.start} />}
                </span>
                <b className="findings-name">{item.name} <YearLabel year={item.year} /></b>
                <span className="findings-lift">{category || '카드'} 매출 {pct(item.lift_pct)}</span>
                <small className="findings-range">
                  <span>90% 구간</span>
                  <span className="text-accent">{interval(item.lift_low, item.lift_high)}</span>
                </small>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {up.length > 5 && <p>증가 추정 축제 전체는 아래 비교 목록에서 볼 수 있습니다.</p>}
      {/* 우연히 나올 건수는 전체 매출로만 계산했다. */}
      {chance !== undefined && !category && <p>{expectedChance(chance)}</p>}
    </div>
  )
}
