import { useState } from 'react'
import { Choices } from '../components'
import { loadOpinion, saveOpinion, type Opinion } from './store'

/** 예산을 어떻게 할지에 대한 담당자의 판단. 서비스가 권하는 값이 아니다. */
export const BUDGET_CHOICES = ['늘림', '그대로', '줄임', '다시 검토'] as const

/** 문서마다 따로 저장되는 의견. 다른 문서로 옮기면 그 문서의 의견을 읽는다. */
export function useOpinion(key: string) {
  const [state, setState] = useState(() => ({ key, opinion: loadOpinion(key) }))
  const current = state.key === key ? state : { key, opinion: loadOpinion(key) }
  if (current !== state) setState(current)
  const change = (part: Partial<Opinion>) => {
    const opinion = { ...current.opinion, ...part }
    setState({ key, opinion })
    saveOpinion(key, opinion)
  }
  return [current.opinion, change] as const
}

type Props = {
  title: string
  opinion: Opinion
  onChange: (part: Partial<Opinion>) => void
  choices?: readonly string[]
  /** 저장 버튼에 적을 말. 화면 위쪽의 버튼과 같은 문서이면 같은 말을 쓴다. */
  save: string
  mobilePrimary?: boolean
  printPending?: boolean
}

/** 화면에서 적는 의견 칸. 적은 내용은 PDF의 의견 칸에 그대로 들어간다. */
export function OpinionForm({ title, opinion, onChange, choices, save, mobilePrimary, printPending }: Props) {
  return (
    <section className="opinion">
      <h2>{title}</h2>
      {choices && (
        <Choices
          name="opinion"
          label="다음 예산을 어떻게 할까요?"
          value={opinion.choice}
          options={[['', '아직 정하지 않음'], ...choices.map((choice) => [choice, choice] as const)]}
          onChange={(choice) => onChange({ choice })}
        />
      )}
      <label>
        의견
        <textarea
          rows={4}
          placeholder="예: 야간 행사는 유지하고 주차 안내 예산을 늘린다"
          value={opinion.text}
          onChange={(event) => onChange({ text: event.target.value })}
        />
      </label>
      <label className="opinion-author">
        작성자
        <input value={opinion.author} autoComplete="off" onChange={(event) => onChange({ author: event.target.value })} />
      </label>
      <div className="opinion-end">
        <p className="note">적은 내용은 이 브라우저에만 저장되고 PDF에 함께 담깁니다. 서버로 보내지 않습니다.</p>
        <button type="button" className={mobilePrimary ? 'open mobile-primary' : 'open'} disabled={printPending} onClick={() => window.print()}>
          {printPending ? 'PDF 준비 중' : save}
        </button>
      </div>
    </section>
  )
}
