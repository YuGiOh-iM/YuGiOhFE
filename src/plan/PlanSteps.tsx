import { Link } from 'react-router'
import { festivalPath } from '../FestivalTable'
import { planStartPath } from './conditions'

const STEPS = ['축제 고르기', '비슷한 축제 찾기', '기획 메모 쓰기'] as const

type Props = {
  current: 0 | 1 | 2
  /** 처음에 고른 지난 축제. 있으면 첫 단계는 그 축제를 돌아보는 화면으로 간다. */
  from: string | null
  /** 고른 조건이 담긴 주소의 물음표 뒤 */
  search: string
}

/** 축제 기획의 세 단계. 지금 단계는 노란 칸이고, 고른 조건을 들고 옮겨 다닌다. */
export function PlanSteps({ current, from, search }: Props) {
  const query = search && `?${search}`
  const paths = [from ? `${festivalPath(from)}/review${query}` : planStartPath(search), `/plan/similar${query}`, `/plan/memo${query}`]
  return (
    <ol className="steps">
      {STEPS.map((name, i) => {
        const label = (
          <>
            <b>{i + 1}</b>
            {i === 0 && from ? '축제 돌아보기' : name}
          </>
        )
        return (
          <li key={name} aria-current={i === current ? 'step' : undefined}>
            {i === current ? <span>{label}</span> : <Link to={paths[i]!}>{label}</Link>}
          </li>
        )
      })}
    </ol>
  )
}
