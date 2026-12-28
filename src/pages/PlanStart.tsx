import { Link, Navigate, useSearchParams } from 'react-router'
import { useFestivals } from '../api/queries'
import { Loaded } from '../components'
import { hasPlan } from '../plan/conditions'
import { FestivalChooser } from '../plan/FestivalChooser'
import { PlanSteps } from '../plan/PlanSteps'

const ALL = {}

/** 축제 기획의 첫 단계. 지난 축제를 고르거나 새로 만드는 축제로 시작한다. */
export function PlanStart() {
  const [params] = useSearchParams()
  const festivals = useFestivals(ALL)
  // 조건이 담긴 옛 주소는 비슷한 축제 찾기로 보낸다.
  if (hasPlan(params)) return <Navigate to={`/plan/similar?${params}`} replace />
  return (
    <article className="sheet">
      <div className="hero">
        <PlanSteps current={0} from={null} search="" />
        <h1>어떤 축제를 준비하나요?</h1>
        <p className="lead">지난 축제를 고르면 그 축제를 돌아본 뒤 비슷한 축제를 찾아 줍니다.</p>
        <Link className="start-new" to="/plan/similar">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span>
            <b>새로 만드는 축제</b>
            <small>지난 축제 없이 기간, 계절, 장소만 골라 시작합니다</small>
          </span>
        </Link>
        <Loaded query={festivals}>{({ items }) => <FestivalChooser items={items} />}</Loaded>
      </div>
    </article>
  )
}
