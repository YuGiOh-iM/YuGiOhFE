import type { FestivalItem } from '../api/client'
import { EvidenceChart, HOW_TO_READ } from '../council/EvidenceChart'
import type { Question } from '../council/questions'
import { budget } from '../format'
import { statusLabel } from '../options'
import { Paper, Part } from './Paper'

type Props = { festival: FestivalItem; groups: { title: string; items: Question[] }[] }

/** 회의에 들고 갈 시의회 예상 질문과 답변 */
export const CouncilPaper = ({ festival, groups }: Props) => (
  <Paper
    kind="시의회 예상 질문과 답변"
    title={`${festival.name} ${festival.year}`}
    facts={[
      ['장소', `${festival.city}시 ${festival.main_dong_name ?? '(동 모름)'}`],
      ['기간', `${festival.start} ~ ${festival.end} (${festival.days}일)`],
      ['결산', budget(festival.budget_mwon)],
      ['매출 효과', statusLabel(festival.status, festival.lift_pct)],
    ]}
  >
    <p className="paper-note">{HOW_TO_READ}</p>
    {groups.map(({ title, items }) => (
      <Part key={title} title={title}>
        <ul className="paper-council">
          {items.map(({ question, answer, chart, evidence, prepare }) => (
            <li key={question}>
              <h3>{question}</h3>
              <p>{answer}</p>
              {chart && <EvidenceChart chart={chart} />}
              {evidence.map((text) => (
                <small key={text}>{text}</small>
              ))}
              {prepare && (
                <small>
                  <b>따로 준비할 자료</b> {prepare}
                </small>
              )}
            </li>
          ))}
        </ul>
      </Part>
    ))}
  </Paper>
)
