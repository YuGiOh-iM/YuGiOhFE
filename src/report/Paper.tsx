import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useSummary } from '../api/queries'
import type { Opinion } from '../opinion/store'
import './paper.css'

type Props = {
  /** 문서 종류. 예: 축제 예산 검토서 */
  kind: string
  title: string
  /** 제목 아래 기본 정보 표 */
  facts: readonly (readonly [label: string, value: ReactNode])[]
  children: ReactNode
  compact?: boolean
}

const today = () => {
  const now = new Date()
  return `${now.getFullYear()}. ${now.getMonth() + 1}. ${now.getDate()}.`
}

/** 인쇄하거나 PDF로 저장할 때만 나오는 A4 보고서. 화면의 방과 보드 대신 이 종이가 찍힌다. */
export function Paper({ kind, title, facts, children, compact }: Props) {
  const { data: summary } = useSummary()
  // PDF로 저장할 때 브라우저가 문서 제목을 파일 이름으로 쓴다.
  useEffect(() => {
    const before = document.title
    const name = () => void (document.title = `${kind} - ${title}`)
    const restore = () => void (document.title = before)
    window.addEventListener('beforeprint', name)
    window.addEventListener('afterprint', restore)
    return () => {
      restore()
      window.removeEventListener('beforeprint', name)
      window.removeEventListener('afterprint', restore)
    }
  }, [kind, title])

  return createPortal(
    <article className="paper" data-compact={compact || undefined} aria-hidden="true">
      <div className="paper-top">
        <b>{kind}</b>
        <span>뽑은 날 {today()}</span>
      </div>
      <h1>{title}</h1>
      <dl className="paper-facts">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {summary?.model_version.startsWith('sample') && (
        <p className="paper-caution">예시 데이터입니다. 축제와 숫자는 모두 지어낸 값입니다.</p>
      )}
      {children}
      <div className="paper-source">
        <p>
          카드 매출만 다루며 현금 매출과 주민 만족은 들어 있지 않습니다. 매출 효과는 모두 추정값이고, 90% 구간은 실제 값이
          있을 법한 범위입니다.
        </p>
        {summary && (
          <p>
            자료 기간 {summary.data_start} ~ {summary.data_end}, 만든 곳 ‘축제가 남긴 진짜 선물’
          </p>
        )}
      </div>
    </article>,
    document.body,
  )
}

/** 번호가 붙는 항목. 번호는 빠진 항목이 있어도 이어지게 CSS가 센다. */
export const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="paper-part">
    <h2>{title}</h2>
    {children}
  </section>
)

type OpinionProps = { title: string; opinion: Opinion; choices?: readonly string[]; lines: number }

/** 화면에서 적은 의견. 적지 않았으면 뽑은 뒤 손으로 적게 줄을 비워 둔다. */
export const OpinionPart = ({ title, opinion, choices = [], lines }: OpinionProps) => (
  <Part title={title}>
    <dl className="paper-opinion">
      {choices.length > 0 && (
        <>
          <dt>판단</dt>
          <dd className="paper-choices">
            {choices.map((choice) => (
              <span key={choice} data-checked={choice === opinion.choice || undefined}>
                {choice}
              </span>
            ))}
          </dd>
        </>
      )}
      <dt>내용</dt>
      <dd className="paper-said">
        {opinion.text.trim() || Array.from({ length: lines }, (_, i) => <i key={i} />)}
      </dd>
      <dt>작성자</dt>
      <dd>{opinion.author.trim()}</dd>
      <dt>확인</dt>
      <dd className="paper-sign">(서명)</dd>
    </dl>
  </Part>
)
