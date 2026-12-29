import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface ProjectSummary {
  id: number
  name: string
  description: string
  status: string
  created_at: string
  updated_at: string
}

interface AppState {
  theme: 'dark' | 'light'
  toggleTheme: () => void
  activeProject: ProjectSummary | null
  setActiveProject: (project: ProjectSummary | null) => void
  sidebarCollapsed: boolean
  toggleSidebar: () => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'dark',
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      activeProject: null,
      setActiveProject: (project) => set({ activeProject: project }),
      sidebarCollapsed: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
    }),
    { name: 'genesis-preferences' },
  ),
)
