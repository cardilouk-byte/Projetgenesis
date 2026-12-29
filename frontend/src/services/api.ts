import type { ProjectSummary } from '../store/useAppStore'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000'

export interface Health {
  status: string
  version: string
  database: string
  workspace: string
  ai: string
}

export interface TreeNode {
  name: string
  path: string
  type: 'file' | 'folder'
  size?: number
  children?: TreeNode[]
}

export interface Activity {
  id: number
  project_id: number | null
  project_name?: string | null
  action: string
  details: string
  created_at: string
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
  openProject: (id: number) => request<ProjectSummary>(`/api/projects/${id}/open`, { method: 'POST' }),
  deleteProject: (id: number) => request<void>(`/api/projects/${id}`, { method: 'DELETE' }),

  listTree: (projectId: number) => request<TreeNode[]>(`/api/projects/${projectId}/files/tree`),
  createNode: (
    projectId: number,
    data: { name: string; type: 'file' | 'folder'; parent?: string; content?: string },
  ) =>
    request<TreeNode>(`/api/projects/${projectId}/files/nodes`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  renameNode: (projectId: number, data: { path: string; new_name: string }) =>
    request<TreeNode>(`/api/projects/${projectId}/files/node`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteNode: (projectId: number, path: string) =>
    request<void>(`/api/projects/${projectId}/files/node?path=${encodeURIComponent(path)}`, {
      method: 'DELETE',
    }),
  readContent: (projectId: number, path: string) =>
    request<{ path: string; content: string }>(
      `/api/projects/${projectId}/files/content?path=${encodeURIComponent(path)}`,
    ),
  writeContent: (projectId: number, path: string, content: string) =>
    request<{ path: string; size: number }>(`/api/projects/${projectId}/files/content`, {
      method: 'PUT',
      body: JSON.stringify({ path, content }),
    }),

  listActivities: (limit = 50) => request<Activity[]>(`/api/activities?limit=${limit}`),
  listProjectActivities: (projectId: number) =>
    request<Activity[]>(`/api/projects/${projectId}/activities`),
}
