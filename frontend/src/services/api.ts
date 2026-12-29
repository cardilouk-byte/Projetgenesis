import type { ProjectSummary } from '../store/useAppStore'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000'

export interface Health {
  status: string
  version: string
  database: string
  workspace: string
  ai: string
  ai_model?: string | null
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

export interface AIConfig {
  provider: string
  base_url: string
  model: string
  has_api_key: boolean
}

export interface AgentDef {
  id: string
  name: string
  role: string
}

export interface AgentTask {
  id: number
  agent_role: string
  task: string
  status: string
  result: string
  created_at: string
}

export interface DbQueryResult {
  columns: string[]
  rows: unknown[][]
  rowcount: number
}

export interface TerminalExecResult {
  need_confirmation: boolean
  command?: string
  exit_code: number | null
  output: string
}

export interface AIProvidersStatus {
  settings: AIConfig
  ollama_local: { url: string; detected: boolean; models: string[]; error: string | null }
  active: {
    provider: string
    reachable: boolean
    models: string[]
    error: string | null
    model_configured: string
  }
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

async function streamRequest(
  path: string,
  body: unknown,
  onChunk: (text: string) => void,
  signal?: AbortSignal,
): Promise<void> {
  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { detail?: string } | null
    throw new Error(body?.detail ?? `HTTP ${res.status}`)
  }
  if (!res.body) throw new Error('Réponse sans corps')
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    onChunk(decoder.decode(value, { stream: true }))
  }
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

  getAIConfig: () => request<AIConfig>('/api/ai/config'),
  updateAIConfig: (data: { provider?: string; base_url?: string; model?: string; api_key?: string }) =>
    request<AIConfig>('/api/ai/config', { method: 'PUT', body: JSON.stringify(data) }),
  testAIConnection: () =>
    request<{ ok: boolean; models: string[] }>('/api/ai/test', { method: 'POST' }),
  aiProviders: () => request<AIProvidersStatus>('/api/ai/providers'),
  chat: (
    message: string,
    history: { role: string; content: string }[],
    onChunk: (text: string) => void,
    signal?: AbortSignal,
  ) => streamRequest('/api/ai/chat', { message, history }, onChunk, signal),
  analyzeIdea: (idea: string, onChunk: (text: string) => void) =>
    streamRequest('/api/ai/architect/analyze', { idea }, onChunk),
  generateRequirements: (idea: string, onChunk: (text: string) => void) =>
    streamRequest('/api/ai/requirements/generate', { idea }, onChunk),

  terminalExec: (projectId: number, command: string, confirmed = false) =>
    request<TerminalExecResult>(`/api/projects/${projectId}/terminal/exec`, {
      method: 'POST',
      body: JSON.stringify({ command, confirmed }),
    }),

  dbTables: (projectId: number, database: string) =>
    request<{ tables: { name: string; sql: string }[] }>(
      `/api/projects/${projectId}/database/tables?database=${encodeURIComponent(database)}`,
    ),
  dbQuery: (projectId: number, database: string, query: string) =>
    request<DbQueryResult>(`/api/projects/${projectId}/database/query`, {
      method: 'POST',
      body: JSON.stringify({ database, query }),
    }),

  agentsList: () => request<AgentDef[]>('/api/agents'),
  runAgents: (projectId: number, goal: string, maxTasks = 3) =>
    request<{ plan: { agent: string; task: string }[]; tasks: AgentTask[] }>(
      `/api/projects/${projectId}/agents/run`,
      { method: 'POST', body: JSON.stringify({ goal, max_tasks: maxTasks }) },
    ),
  agentTasks: (projectId: number) =>
    request<AgentTask[]>(`/api/projects/${projectId}/agents/tasks`),
}
