import type { ProjectSummary } from '../store/useAppStore'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000'

export interface Health {
  status: string
  version: string
  database: string
  workspace: string
  ai: string
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { detail?: string } | null
    throw new Error(body?.detail ?? `HTTP ${res.status}`)
  }
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

export const api = {
  health: () => request<Health>('/api/health'),
  listProjects: () => request<ProjectSummary[]>('/api/projects'),
  getProject: (id: number) => request<ProjectSummary>(`/api/projects/${id}`),
  createProject: (data: { name: string; description: string }) =>
    request<ProjectSummary>('/api/projects', { method: 'POST', body: JSON.stringify(data) }),
  deleteProject: (id: number) => request<void>(`/api/projects/${id}`, { method: 'DELETE' }),
}
