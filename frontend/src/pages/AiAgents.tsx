import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import { AlertTriangle, Bot, FolderOpen, Play } from 'lucide-react'
import { api, type AgentDef, type AgentTask } from '../services/api'
import { useAppStore } from '../store/useAppStore'

export default function AiAgents() {
  const activeProject = useAppStore((s) => s.activeProject)
  const projectId = activeProject?.id ?? null
  const [agents, setAgents] = useState<AgentDef[]>([])
  const [tasks, setTasks] = useState<AgentTask[]>([])
  const [goal, setGoal] = useState('')
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.agentsList().then(setAgents).catch(() => setAgents([]))
  }, [])

  const loadTasks = useCallback(() => {
    if (projectId === null) return
    api.agentTasks(projectId).then(setTasks).catch(() => setTasks([]))
  }, [projectId])

  useEffect(() => {
    setTasks([])
    loadTasks()
  }, [loadTasks])

  const run = async () => {
    if (projectId === null || !goal.trim() || running) return
    setRunning(true)
    setError(null)
    try {
      const res = await api.runAgents(projectId, goal.trim())
      setTasks([...res.tasks, ...tasks])
      setGoal('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur inconnue')
    } finally {
      setRunning(false)
    }
  }

  const agentName = (id: string) => agents.find((a) => a.id === id)?.name ?? id

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold">
          <Bot className="h-6 w-6 text-cyan-500" />
          AI Agents
        </h1>
        <p className="text-sm text-slate-500">
          Orchestration vérifiable : un coordinateur répartit des tâches entre 12 rôles, exécutées
          séquentiellement par le moteur IA configuré. Un seul moteur — pas de faux agents multiples.
          Résultats persistés en base.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
        {agents.map((a) => (
          <div key={a.id} className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900/60">
            <p className="text-sm font-medium">{a.name}</p>
            <p className="text-xs text-slate-500">{a.role}</p>
          </div>
        ))}
      </div>

      {projectId === null ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-700">
          <FolderOpen className="h-8 w-8 text-slate-400" />
          <p className="text-sm text-slate-500">Ouvrez un projet pour lancer la coordination des agents.</p>
          <Link to="/projects" className="rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500">
            Voir mes projets
          </Link>
        </div>
      ) : (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/60">
          <p className="text-sm font-medium">Coordination sur « {activeProject?.name} »</p>
          <textarea
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            rows={3}
            placeholder="Objectif : ex : créer une application de gestion scolaire…"
            className="w-full rounded-lg border border-slate-300 bg-transparent p-3 text-sm outline-none focus:border-cyan-500 dark:border-slate-700"
          />
          <button
            onClick={() => void run()}
            disabled={running || !goal.trim()}
            className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-40"
          >
            <Play className="h-4 w-4" />
            {running ? 'Coordination en cours…' : 'Lancer la coordination'}
          </button>
          <p className="text-xs text-slate-500">
            Le coordinateur génère un plan (2 à 4 tâches) puis chaque rôle exécute sa tâche. Les erreurs
            sont enregistrées avec le statut « error ».
          </p>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-500">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {tasks.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-semibold">Tâches des agents ({tasks.length})</h2>
          {tasks.map((t) => (
            <div key={t.id} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{agentName(t.agent_role)}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] ${
                    t.status === 'done'
                      ? 'bg-emerald-500/10 text-emerald-500'
                      : t.status === 'error'
                        ? 'bg-red-500/10 text-red-500'
                        : 'bg-amber-500/10 text-amber-500'
                  }`}
                >
                  {t.status}
                </span>
                <span className="ml-auto text-[10px] text-slate-500">
                  {new Date(t.created_at).toLocaleString('fr-FR')}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">{t.task}</p>
              {t.result && (
                <div className="prose prose-sm mt-2 max-w-none rounded-lg bg-slate-100 p-3 dark:prose-invert dark:bg-slate-800">
                  <ReactMarkdown>{t.result}</ReactMarkdown>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
