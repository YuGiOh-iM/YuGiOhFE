import type { UseQueryResult } from '@tanstack/react-query'
import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router'
import type { Status } from './api/client'
import { ApiError } from './api/queries'
import { statusLabel } from './options'

/** 불러오는 중과 오류를 한곳에서 처리하고, 값이 있을 때만 내용을 그린다. */
export function Loaded<T>({ query, children }: { query: UseQueryResult<T>; children: (data: T) => ReactNode }) {
  if (query.data !== undefined) return children(query.data)
  if (!query.isError) return <p role="status">불러오는 중입니다.</p>
  const status = query.error instanceof ApiError ? query.error.status : null
  return (
    <div role="alert" className="failed">
      <p>{errorMessage(status)}</p>
      {status === 404 ? (
        <Link className="open" to="/budget">
          축제 목록 보기
        </Link>
      ) : (
        <button type="button" className="open" onClick={() => query.refetch()}>
          다시 불러오기
        </button>
      )}
    </div>
  )
}

function errorMessage(status: number | null) {
  if (status === 404) return '없는 축제입니다. 목록에서 다시 골라 주세요.'
  if (status === 503) return '분석 결과가 아직 준비되지 않았습니다.'
  return '결과를 불러오지 못했습니다. 잠시 뒤에 다시 불러와 주세요.'
}

/** 이보다 짧은 이름은 휴대폰의 좁은 칸에서도 한 줄에 들어간다. */
const LONG_NAME = 9

/** 붙여 쓴 긴 축제 이름이 좁은 칸에서 '페/스티벌'처럼 낱말 가운데서 끊기지 않게, 끊어도 되는 자리를 알려 준다. */
export function FestivalName({ name }: { name: string }) {
  if (name.length < LONG_NAME) return name
  return name.split(/(?<=[^ ])(?=애니메이션|판타스틱|페스티벌|영화제|박람회|과학축제|스포츠제전|거리극축제)/).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {part}
    </Fragment>
  ))
}

/** 축제가 열린 날. 좁은 화면에서도 날짜 하나의 가운데는 끊기지 않게 한다. */
export function Held({ festival: { start, end, days } }: { festival: { start: string; end: string; days: number } }) {
  return (
    <span className="date">
      <span>{start} ~</span> <span>{end} ({days}일)</span>
    </span>
  )
}

/** 축제 이름 바로 옆에 붙이는 연도 라벨. 목록의 여러 해, 큰 제목, 해마다 견주는 표에서는 쓰지 않고 글자로 적는다. */
export function YearLabel({ year }: { year: number }) {
  return <span className="year-label">{year}년</span>
}

/** API의 판정을 처음 보는 사람도 아는 말로 바꿔 쓴다. */
export function StatusBadge({ status, lift }: { status: Status | null; lift: number | null }) {
  const label = statusLabel(status, lift)
  return (
    <span className="badge" data-status={label}>
      {label}
    </span>
  )
}

type ChoicesProps = {
  name: string
  label: string
  value: string
  onChange: (value: string) => void
  options: readonly (readonly [value: string, label: string])[]
}

/** 고를 것이 적을 때 모두 펼쳐 두는 선택 줄 */
export function Choices({ name, label, value, onChange, options }: ChoicesProps) {
  return (
    <fieldset>
      <legend>{label}</legend>
      <div className="segments">
        {options.map(([option, text]) => (
          <label key={option}>
            <input type="radio" name={name} checked={option === value} onChange={() => onChange(option)} />
            <span>{text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

type SelectProps = {
  placeholder?: string
  label: string
  value: string
  onChange: (value: string) => void
  options: readonly (readonly [value: string, label: string])[]
}

export function Select({ label, value, onChange, options, placeholder = '전체' }: SelectProps) {
  return (
    <label className="field">
      {label}
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{placeholder}</option>
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </label>
  )
}
