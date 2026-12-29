import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import RightPanel from './components/RightPanel'
import Sidebar from './components/Sidebar'
import StatusBar from './components/StatusBar'
import TopBar from './components/TopBar'
import { api, type Health } from './services/api'
import { useAppStore } from './store/useAppStore'
import AiAgents from './pages/AiAgents'
import AiArchitect from './pages/AiArchitect'
import ApiCenter from './pages/ApiCenter'
import DatabaseStudio from './pages/DatabaseStudio'
import DebugCenter from './pages/DebugCenter'
import Dashboard from './pages/Dashboard'
import Deployment from './pages/Deployment'
import Documentation from './pages/Documentation'
import FileExplorer from './pages/FileExplorer'
import Integrations from './pages/Integrations'
import KnowledgeBase from './pages/KnowledgeBase'
import LivePreview from './pages/LivePreview'
import MyProjects from './pages/MyProjects'
import NewProject from './pages/NewProject'
import ProjectHistory from './pages/ProjectHistory'
import Requirements from './pages/Requirements'
import SecurityCenter from './pages/SecurityCenter'
import SettingsPage from './pages/SettingsPage'
import SystemArchitecture from './pages/SystemArchitecture'
import TestingCenter from './pages/TestingCenter'
import TerminalPage from './pages/TerminalPage'
import UiUxDesigner from './pages/UiUxDesigner'
import WorkflowAutomation from './pages/WorkflowAutomation'

const CodeStudio = lazy(() => import('./pages/CodeStudio'))

export default function App() {
  const theme = useAppStore((s) => s.theme)
  const [health, setHealth] = useState<Health | null>(null)
  const [healthError, setHealthError] = useState<string | null>(null)

  const refreshHealth = useCallback(() => {
    api
      .health()
      .then((h) => {
        setHealth(h)
        setHealthError(null)
      })
      .catch((e: unknown) => {
        setHealth(null)
        setHealthError(e instanceof Error ? e.message : 'Erreur inconnue')
      })
  }, [])

  useEffect(() => {
    refreshHealth()
  }, [refreshHealth])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  return (
    <HashRouter>
      <div className="flex h-full flex-col">
        <TopBar health={health} />
        <div className="flex min-h-0 flex-1">
          <Sidebar />
          <main className="min-w-0 flex-1 overflow-y-auto">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/projects/new" element={<NewProject />} />
              <Route path="/projects" element={<MyProjects />} />
              <Route path="/architect" element={<AiArchitect />} />
              <Route path="/requirements" element={<Requirements />} />
              <Route path="/architecture" element={<SystemArchitecture />} />
              <Route path="/designer" element={<UiUxDesigner />} />
              <Route
                path="/code"
                element={
                  <Suspense fallback={<p className="p-6 text-sm text-slate-500">Chargement de l'éditeur…</p>}>
                    <CodeStudio />
                  </Suspense>
                }
              />
              <Route path="/files" element={<FileExplorer />} />
              <Route path="/database" element={<DatabaseStudio />} />
              <Route path="/api-center" element={<ApiCenter />} />
              <Route path="/terminal" element={<TerminalPage />} />
              <Route path="/preview" element={<LivePreview />} />
              <Route path="/testing" element={<TestingCenter />} />
              <Route path="/debug" element={<DebugCenter />} />
              <Route path="/security" element={<SecurityCenter />} />
              <Route path="/deployment" element={<Deployment />} />
              <Route path="/docs" element={<Documentation />} />
              <Route path="/agents" element={<AiAgents />} />
              <Route path="/workflows" element={<WorkflowAutomation />} />
              <Route path="/history" element={<ProjectHistory />} />
              <Route path="/knowledge" element={<KnowledgeBase />} />
              <Route path="/integrations" element={<Integrations />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Dashboard />} />
            </Routes>
          </main>
          <RightPanel />
        </div>
        <StatusBar health={health} healthError={healthError} onRetry={refreshHealth} />
      </div>
    </HashRouter>
  )
}
