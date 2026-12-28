import { useState } from 'react'
import { Tag } from '../plan/Tag'
import type { PrepRow } from './prep'

/** 처음에 보여 주는 수. 나머지는 펼쳐서 고른다. */
const FIRST = 5

type Props = {
  /** 후기 글 수 */
  total: number
  rows: PrepRow[]
  onChange: (keyword: string, value: { on: boolean; text: string }) => void
}

/** 지난 축제 후기의 아쉬웠던 점을 고르면 준비할 일이 되는 칸. 고른 것만 PDF에 담긴다. */
export function PrepList({ total, rows, onChange }: Props) {
  const list = (part: PrepRow[]) => (
    <ul>
      {part.map(({ keyword, count, on, text }) => (
        <li key={keyword} data-on={on || undefined}>
          <label>
            <input type="checkbox" checked={on} onChange={(event) => onChange(keyword, { on: event.target.checked, text })} />
            <span>{keyword}</span>
            <small>{count}건 언급</small>
          </label>
          {on && (
            <textarea
              rows={1}
              aria-label={`${keyword}: 준비할 일`}
              placeholder="준비할 일을 적으세요"
              value={text}
              onChange={(event) => onChange(keyword, { on, text: event.target.value })}
            />
          )}
        </li>
      ))}
    </ul>
  )
  const rest = rows.slice(FIRST)
  // 접힌 곳에 고른 것이 있으면 처음부터 펼친다. 고르는 동안에는 저절로 접히지 않게 처음 값을 그대로 쓴다.
  const [open] = useState(() => rest.some(({ on }) => on))
  return (
    <div className="memo-field memo-prep" data-field="prep">
      <h3>
        <Tag icon="prep">지난번 아쉬웠던 점, 무엇을 준비할까요?</Tag>
      </h3>
      <p>
        지난 축제 후기 {total}건에서 나온 아쉬운 점입니다. 고르면 준비할 일의 예시가 적히니, 우리 축제에 맞게 고쳐 쓰세요.
      </p>
      {list(rows.slice(0, FIRST))}
      {rest.length > 0 && (
        <details open={open}>
          <summary>{rest.length}개 더 보기</summary>
          {list(rest)}
        </details>
      )}
    </div>
  )
}
