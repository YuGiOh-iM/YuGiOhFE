import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { Status } from './api/client'
import { ApiError } from './api/queries'
import { statusLabel } from './options'
import { held } from './room/search'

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
        <button type="button" onClick={() => query.refetch()}>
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

/** 축제가 열린 날. 좁은 화면에서 날짜 가운데가 끊기지 않게 한다. */
export function Held({ festival: { start, end, days } }: { festival: { start: string; end: string; days: number } }) {
  return (
    <span className="date">
      {start} ~ {end} ({days}일)
    </span>
  )
}

/** 축제가 열린 해. 어느 화면에서나 같은 파란 라벨로 보여 준다. */
export function YearLabel({ year }: { year: number }) {
  return <span className="year-label">{year}년</span>
}

/** 같은 축제가 열린 해들 */
export function HeldYears({ years }: { years: number[] }) {
  const { span, count } = held(years)
  return (
    <>
      <span className="year-label">{span}</span>
      {count}
    </>
  )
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
