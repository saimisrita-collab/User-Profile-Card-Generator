import type { Profile, ProfilePayload } from './types'
const request = async <T,>(path: string, init?: RequestInit): Promise<T> => {
  const res = await fetch(`/api${path}`, { ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) } })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.detail || `Request failed (${res.status})`)
  }
  if (res.status === 204) return undefined as T
  return res.json()
}
export const api = {
  list: () => request<Profile[]>('/profiles'),
  create: (data: ProfilePayload) => request<Profile>('/profiles', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: ProfilePayload) => request<Profile>(`/profiles/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  publish: (id: number) => request<Profile>(`/profiles/${id}/publish`, { method: 'POST' }),
  unpublish: (id: number) => request<Profile>(`/profiles/${id}/unpublish`, { method: 'POST' }),
  remove: (id: number) => request<void>(`/profiles/${id}`, { method: 'DELETE' }),
  enhance: (bio: string, style: string) => request<{enhanced_bio: string; mode: string; note: string}>('/profiles/enhance', { method: 'POST', body: JSON.stringify({ bio, style }) }),
  analytics: (id: number) => request<{views: number; link_clicks: number; top_links: [string, number][]; views_last_7_days: number[]}>(`/profiles/${id}/analytics`)
}
