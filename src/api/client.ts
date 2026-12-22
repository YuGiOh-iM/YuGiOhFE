import createClient from 'openapi-fetch'
import type { components, paths } from './schema'

export type FestivalItem = components['schemas']['FestivalItem']
export type Status = components['schemas']['Status']

export const api = createClient<paths>({
  baseUrl: import.meta.env.VITE_API_URL || 'http://localhost:8000',
})
