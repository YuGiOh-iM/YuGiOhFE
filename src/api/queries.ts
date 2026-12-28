import { queryOptions, useQueries, useQuery } from '@tanstack/react-query'
import { api } from './client'
import type { paths } from './schema'

export type FestivalFilter = NonNullable<paths['/api/festivals']['get']['parameters']['query']>
export type SimilarFilter = NonNullable<paths['/api/similar-festivals']['get']['parameters']['query']>

/** 실패하면 던져서 TanStack Query가 오류로 다루게 한다. */
async function unwrap<T>(request: Promise<{ data?: T; error?: unknown; response: Response }>): Promise<T> {
  const { data, response } = await request
  if (data === undefined) throw new ApiError(response.status)
  return data
}

export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`API 오류 ${status}`)
  }
}

export const useSummary = () =>
  useQuery({ queryKey: ['summary'], queryFn: () => unwrap(api.GET('/api/summary')) })

export const useFestivals = (query: FestivalFilter) =>
  useQuery({
    queryKey: ['festivals', query],
    queryFn: () => unwrap(api.GET('/api/festivals', { params: { query } })),
  })

const festivalQuery = (eventId: string) =>
  queryOptions({
    queryKey: ['festival', eventId],
    queryFn: () => unwrap(api.GET('/api/festivals/{event_id}', { params: { path: { event_id: eventId } } })),
    enabled: eventId !== '',
  })

export const useFestival = (eventId: string) => useQuery(festivalQuery(eventId))

export const useFestivalDetails = (eventIds: string[]) => useQueries({ queries: eventIds.map(festivalQuery) })

export const useSimilar = (query: SimilarFilter) =>
  useQuery({
    queryKey: ['similar', query],
    queryFn: () => unwrap(api.GET('/api/similar-festivals', { params: { query } })),
  })

export const useModelComparison = () =>
  useQuery({ queryKey: ['model-comparison'], queryFn: () => unwrap(api.GET('/api/model-comparison')) })
