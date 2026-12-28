import { useRef } from 'react'
import { useParams } from 'react-router'
import type { FestivalDetail, FestivalItem } from '../api/client'
import { useFestival, useFestivals, useSummary } from '../api/queries'
import { Loaded } from '../components'
import { Drawer } from '../Drawer'
import { EvidenceChart, HOW_TO_READ } from '../council/EvidenceChart'
import { GROUPS, questionsFor, type Question } from '../council/questions'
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
          {(detail) => <Questions detail={detail} years={sameFestival(festivals.data?.items ?? [], detail.festival)} />}
        </Loaded>
      )}
    </Drawer>
  )
}

function Questions({ detail, years }: { detail: FestivalDetail; years: FestivalItem[] }) {
  const { festival } = detail
  const { data: summary } = useSummary()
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
  const sections = useRef<Partial<Record<string, HTMLElement | null>>>({})
  return (
    <>
      <CouncilPaper festival={festival} groups={groups} />
      <div className="drawer-head">
        <p>
          <b>
            {festival.name} {festival.year}
          </b>{' '}
          시의회 예산 심의 준비
        </p>
        <h2>시의회에서 이런 질문 {questions.length}개가 나올 수 있습니다.</h2>
        <p>실제 회의록이 아니라 분석 결과를 보고 만든 질문입니다. 얼마나 답할 수 있는지에 따라 나눴습니다.</p>
        <ul className="council-tally">
          {groups.map(({ basis, short, items }) => (
            <li key={basis}>
              <button type="button" data-basis={basis} onClick={() => sections.current[basis]?.scrollIntoView({ behavior: 'smooth' })}>
                <strong>{items.length}개</strong>
                {short}
              </button>
            </li>
          ))}
        </ul>
        <p>{HOW_TO_READ}</p>
        <button type="button" className="council-print" onClick={() => window.print()}>
          질문과 답변 PDF로 저장
        </button>
      </div>
      {groups.map(({ basis, title, guide, items }) => (
        <section
          key={basis}
          data-basis={basis}
          ref={(element) => {
            sections.current[basis] = element
          }}
        >
          <h3>
            {title} {items.length}개
          </h3>
          <p className="council-guide">{guide}</p>
          <ul className="council">
            {items.map((item) => (
              <Answer key={item.question} item={item} />
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}

const Answer = ({ item: { question, answer, chart, evidence, prepare } }: { item: Question }) => (
  <li>
    <h4 className="council-ask">
      <i>질문</i>
      <span>{question}</span>
    </h4>
    <div className="council-answer">
      <i>답변</i>
      <p>{answer}</p>
      {(chart || evidence.length > 0) && (
        <div className="council-more">
          <b>근거</b>
          {chart && <EvidenceChart chart={chart} />}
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
  </li>
)
