import { Link, Navigate, Route, Routes, useLocation } from 'react-router'
import { useSummary } from './api/queries'
import { Budget } from './pages/Budget'
import { BudgetSheet } from './pages/BudgetSheet'
import { Council } from './pages/Council'
import { Home } from './pages/Home'
import { Memo } from './pages/Memo'
import { Models } from './pages/Models'
import { Plan } from './pages/Plan'
import { PlanCompare } from './pages/PlanCompare'
import { PlanStart } from './pages/PlanStart'
import { Review } from './pages/Review'
import { Stage } from './room/Stage'
import { viewOf } from './room/view'
import { Carol } from './sound/Carol'

const MENU = [
  { view: 'tree', to: '/', name: '홈' },
  { view: 'budget', to: '/budget', name: '예산 검토' },
  { view: 'plan', to: '/plan', name: '축제 기획' },
] as const

/** 2022-01-01을 2022년 1월로 쓴다. */
const yearMonth = (date: string) => `${date.slice(0, 4)}년 ${Number(date.slice(5, 7))}월`

export function App() {
  const { data: summary } = useSummary()
  const location = useLocation()
  const view = viewOf(location)
  const footer = (
    <footer>
      <dl>
        <div>
          <dt>무엇을 셌나요?</dt>
          <dd><strong className="text-accent-inverse">카드 매출</strong>만 셌습니다.</dd>
          <dd>현금 매출과 주민 만족은 들어 있지 않습니다.</dd>
        </div>
        <div>
          <dt>정확한 값인가요?</dt>
          <dd>매출이 달라진 비율은 추정한 값입니다.</dd>
          <dd>
            <Link to="/models">예측이 얼마나 맞는지 보기</Link>
          </dd>
        </div>
        <div>
          <dt>언제 자료인가요?</dt>
          {summary && (
            <dd>
              {yearMonth(summary.data_start)}부터 {yearMonth(summary.data_end)}까지입니다.
            </dd>
          )}
          <dd>첫 화면의 지도 경계는 통계청 자료입니다.</dd>
        </div>
      </dl>
    </footer>
  )
  return (
    <>
      <header>
        <Link className="brand" to="/">
          축제가 남긴 진짜 선물
        </Link>
        <nav>
          {MENU.map((item) => (
            <Link key={item.view} to={item.to} aria-current={item.view === view || undefined}>
              {item.name}
            </Link>
          ))}
        </nav>
        <Carol />
        {summary?.model_version.startsWith('sample') && (
          <p className="sample-notice">예시 데이터입니다. 축제와 숫자는 모두 지어낸 값입니다.</p>
        )}
      </header>
      <main>
        <Routes>
          <Route element={<Stage footer={footer} />}>
            <Route path="/" element={<Home />} />
            <Route path="/budget" element={<Budget />} />
            <Route path="/festivals" element={<Navigate to={`/budget${location.search}`} replace />} />
            <Route path="/festivals/:eventId" element={<BudgetSheet />}>
              <Route path="questions" element={<Council />} />
            </Route>
            <Route path="/festivals/:eventId/review" element={<Review />} />
            <Route path="/plan" element={<PlanStart />} />
            <Route path="/plan/similar" element={<Plan />} />
            <Route path="/plan/compare" element={<PlanCompare />} />
            <Route path="/plan/memo" element={<Memo />} />
            <Route path="/models" element={<Models />} />
            <Route path="*" element={<p className="lost">없는 화면입니다. 위 메뉴에서 다시 골라 주세요.</p>} />
          </Route>
        </Routes>
      </main>
    </>
  )
}
