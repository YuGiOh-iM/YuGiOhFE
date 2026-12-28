import { useState } from 'react'
import { useParams } from 'react-router'
import type { FestivalDetail, FestivalItem } from '../api/client'
import { useFestival, useFestivals, useSummary } from '../api/queries'
import { Loaded, YearLabel } from '../components'
import { Drawer } from '../Drawer'
import { EvidenceChart } from '../council/EvidenceChart'
import { GROUPS, questionsFor, type Basis, type Question } from '../council/questions'
import { ReadKey } from '../plan/ReadKey'
import { CouncilPaper } from '../report/CouncilPaper'
import { sameFestival } from '../room/search'
import { useGoBack } from '../room/useGoBack'

const ALL = {}

/** 검토서 옆에서 열리는 시의회 예상 질문과 답변. 검토서의 값으로 답할 수 있는 것과 없는 것을 나눠 보여 준다. */
export function Council() {
  const { eventId = '' } = useParams()
  const query = useFestival(eventId)
  const festivals = useFestivals(ALL)
  const goBack = useGoBack()
  // 다른 해의 결과가 와야 질문의 수가 정해진다. 목록을 받지 못하면 이 해의 질문만 보여 준다.
  return (
    <Drawer label="시의회 예상 질문과 답변" onClose={() => goBack?.()}>
      {festivals.isPending ? (
        <p role="status">불러오는 중입니다.</p>
      ) : (
        <Loaded query={query}>
          {(detail) => <Questions key={eventId} detail={detail} years={sameFestival(festivals.data?.items ?? [], detail.festival)} />}
        </Loaded>
      )}
    </Drawer>
  )
}

function Questions({ detail, years }: { detail: FestivalDetail; years: FestivalItem[] }) {
  const { festival } = detail
  const { data: summary, isPending: printPending } = useSummary()
  const questions = questionsFor({
    detail,
    years,
    chance: summary && {
      expected: summary.expected_false_positive,
      analyzed: (summary.status_counts['공개'] ?? 0) + (summary.status_counts['효과 불분명'] ?? 0),
    },
  })
  const groups = GROUPS.map((group) => ({ ...group, items: questions.filter(({ basis }) => basis === group.basis) })).filter(
    ({ items }) => items.length > 0,
  )
  const [picked, setPicked] = useState<Basis>()
  const open = groups.find(({ basis }) => basis === picked) ?? groups[0]!
  // 그래프 읽는 법은 묶음마다 처음 나오는 그래프 아래에 한 번만 적는다.
  const firstLift = open.items.find(({ chart }) => chart?.kind === 'lift')
  return (
    <>
      <CouncilPaper festival={festival} groups={groups} />
      <div className="drawer-head">
        <p>
          {festival.name} <YearLabel year={festival.year} />
        </p>
        <h2>시의회 예상 질문 {questions.length}개</h2>
      </div>
      <div className="council-tabs" role="group" aria-label="질문 묶음">
        {groups.map(({ basis, short, items }) => (
          <button key={basis} type="button" data-basis={basis} aria-pressed={basis === open.basis} onClick={() => setPicked(basis)}>
            <b>{short}</b>
            <span>질문 {items.length}개</span>
          </button>
        ))}
      </div>
      <section className="council-panel" data-basis={open.basis} aria-label={open.title}>
        <p>{open.guide}</p>
        <ul className="council">
          {open.items.map((item) => (
            <Answer key={item.question} item={item} showKey={item === firstLift} />
          ))}
        </ul>
      </section>
      <button type="button" className="council-print" disabled={printPending} onClick={() => window.print()}>
        {printPending ? 'PDF 준비 중' : `질문 ${questions.length}개와 답변 PDF로 저장`}
      </button>
      <p className="council-source">분석 결과를 보고 만든 질문이며, 실제 회의록이 아닙니다.</p>
    </>
  )
}

/** 질문만 보이고, 누르면 그 아래에 답변이 펼쳐진다. */
const Answer = ({ item: { question, answer, chart, evidence, prepare }, showKey }: { item: Question; showKey: boolean }) => (
  <li>
    <details>
      <summary>{question}</summary>
      <div className="council-answer">
        <i>답변</i>
        <p>{answer}</p>
        {(chart || evidence.length > 0) && (
          <div className="council-more">
            <b>근거</b>
            {chart && <EvidenceChart chart={chart} />}
            {showKey && <ReadKey />}
            {evidence.length > 0 && (
              <ul>
                {evidence.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        {prepare && (
          <div className="council-more" data-kind="prepare">
            <b>따로 준비할 자료</b>
            <p>{prepare}</p>
          </div>
        )}
      </div>
    </details>
  </li>
)
