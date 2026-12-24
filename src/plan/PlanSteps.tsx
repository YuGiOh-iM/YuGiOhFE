import { Link } from 'react-router'
import { festivalPath } from '../FestivalTable'

const STEPS = ['지난 축제 돌아보기', '비슷한 축제 찾기', '기획 메모 쓰기'] as const

type Props = {
  current: 0 | 1 | 2
  /** 처음에 고른 지난 축제. 없으면 돌아볼 축제가 없어 첫 단계는 글자로만 둔다. */
  from: string | null
  /** 고른 조건이 담긴 주소의 물음표 뒤 */
  search: string
}

/** 축제 기획의 세 단계. 지금 단계는 노란 칸이고, 고른 조건을 들고 옮겨 다닌다. */
export function PlanSteps({ current, from, search }: Props) {
  const paths = [from && `${festivalPath(from)}/review`, `/plan?${search}`, `/plan/memo?${search}`]
  return (
    <ol className="steps">
      {STEPS.map((name, i) => {
        const path = paths[i]
        const label = (
          <>
            <b>{i + 1}</b>
            {name}
          </>
        )
        return (
          <li key={name} aria-current={i === current ? 'step' : undefined}>
            {path && i !== current ? (
              <Link to={path}>{label}</Link>
            ) : (
              <span>
                {label}
                {!path && <small>지난 축제를 고르면 열립니다</small>}
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}
