import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { useFestivals } from '../api/queries'
import { Loaded } from '../components'
import { chosenLabels, hasPlan } from '../plan/conditions'
import { newDraftId, savedDrafts } from '../plan/drafts'
import { FestivalChooser } from '../plan/FestivalChooser'
import { PlanSteps } from '../plan/PlanSteps'

const ALL = {}

/** 축제 기획의 첫 단계. 지난 축제를 고르거나 새 초안을 만든다. */
export function PlanStart() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const festivals = useFestivals(ALL)
  const resuming = params.get('resume') === '1'
  // 조건이 담긴 옛 주소도 비슷한 축제 화면으로 연결한다.
  if (!resuming && hasPlan(params)) return <Navigate to={`/plan/similar?${params}`} replace />
  const continuing = new URLSearchParams(params)
  continuing.delete('city')
  continuing.delete('resume')
  const search = continuing.toString()
  const drafts = savedDrafts()

  return (
    <article className="sheet">
      <div className="hero">
        <PlanSteps current={0} from={null} search={search} />
        <h1>어떤 축제를 준비하나요?</h1>
        <p className="lead">지난 축제를 고르면 그 축제를 돌아본 뒤 비슷한 축제를 찾아 줍니다.</p>
        <div className="plan-entry">
          <button className="start-new" type="button" onClick={() => void navigate(`/plan/similar?draft=${newDraftId()}`)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
            <span>
              <b>새 축제 기획 시작</b>
              <small>빈 초안에서 조건과 참고 축제를 고릅니다</small>
            </span>
          </button>
          {(resuming || drafts.length > 0) && (
            <div className="plan-resume">
              {resuming && <Link to={`/plan/similar?${search}`}>이 기획 이어서 보기</Link>}
              {drafts.length > 0 && (
                <details>
                  <summary>저장한 새 축제 초안 이어쓰기 ({drafts.length}개)</summary>
                  <ul>
                    {drafts.map(({ id, search: saved, name }, index) => {
                      const conditions = chosenLabels(new URLSearchParams(saved))
                      return (
                        <li key={id}>
                          <Link to={`/plan/memo?${saved}`}>
                            <b>{name || `이름 없는 초안 ${index + 1}`}</b>
                            {conditions.length > 0 && <small>{conditions.join(' · ')}</small>}
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                </details>
              )}
            </div>
          )}
        </div>
        <Loaded query={festivals}>{({ items }) => <FestivalChooser items={items} />}</Loaded>
      </div>
    </article>
  )
}
