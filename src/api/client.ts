import createClient from 'openapi-fetch'
import type { components, paths } from './schema'

export type FestivalItem = components['schemas']['FestivalItem']
export type FestivalDetail = components['schemas']['FestivalDetailResponse']
export type ResultItem = components['schemas']['ResultItem']
export type NearbyTotal = components['schemas']['Nearby']
export type CompositionItem = components['schemas']['CompositionItem']
export type ReviewSummary = components['schemas']['Reviews']
export type ReviewKeyword = components['schemas']['ReviewKeyword']
export type DailyItem = components['schemas']['DailyItem']
export type SimilarResponse = components['schemas']['SimilarResponse']
export type ModelComparison = components['schemas']['ModelComparisonResponse']
export type Status = components['schemas']['Status']

export const api = createClient<paths>({
  baseUrl: import.meta.env.VITE_API_URL || 'http://localhost:8000',
})
