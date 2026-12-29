import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertTriangle, FolderOpen, FolderPlus, RefreshCw } from 'lucide-react'
import { actionLabel } from '../activityLabels'
import { api, type Activity } from '../services/api'
import { useAppStore, type ProjectSummary } from '../store/useAppStore'

export default function Dashboard() {
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null)
  const [activities, setActivities] = useState<Activity[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const setActiveProject = useAppStore((s) => s.setActiveProject)
  const navigate = useNavigate()

  const load = useCallback(() => {
    setError(null)
    api
      .listProjects()
      .then(setProjects)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Erreur inconnue'))
    api
      .listActivities(6)
      .then(setActivities)
      .catch(() => setActivities([]))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const open = async (p: ProjectSummary) => {
    try {
      const opened = await api.openProject(p.id)
      setActiveProject(opened)
      navigate('/files')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur inconnue')
    }
  }

  const drafts = projects?.filter((p) => p.status === 'draft').length ?? 0
  const latest =
    projects && projects.length > 0
      ? [...projects].sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0]
      : null

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-sm text-slate-500">Vue d'ensemble — données réelles de l'API locale.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={load}
            className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-600 hover:bg-slate-200/60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RefreshCw className="h-4 w-4" />
            Actualiser
          </button>
          <Link
            to="/projects/new"
            className="flex items-center gap-2 rounded-lg bg-cyan-600 px-3 py-2 text-sm font-medium text-white hover:bg-cyan-500"
          >
            <FolderPlus className="h-4 w-4" />
            Nouveau projet
          </Link>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-500">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <span>API injoignable : {error}. Démarrez le backend avec `uvicorn backend.main:app --reload`.</span>
          <button onClick={load} className="ml-auto underline">
            Réessayer
          </button>
        </div>
      )}

      {projects === null && !error && (
        <div className="grid grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      )}

      {projects !== null && (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/60">
              <p className="text-xs text-slate-500">Total projets</p>
              <p className="mt-1 text-3xl font-semibold text-cyan-500">{projects.length}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/60">
              <p className="text-xs text-slate-500">Brouillons</p>
              <p className="mt-1 text-3xl font-semibold">{drafts}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/60">
              <p className="text-xs text-slate-500">Dernier projet modifié</p>
              <p className="mt-1 truncate text-lg font-semibold">{latest?.name ?? '—'}</p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/60">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800">
              <h2 className="font-semibold">Projets récents</h2>
            </div>
            {projects.length === 0 ? (
              <div className="flex flex-col items-center gap-3 p-10 text-center">
                <FolderOpen className="h-10 w-10 text-slate-400" />
                <p className="font-medium">Aucun projet pour le moment</p>
                <p className="text-sm text-slate-500">Créez votre premier projet pour le voir apparaître ici.</p>
                <Link
                  to="/projects/new"
                  className="mt-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500"
                >
                  Créer un projet
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {projects.map((p) => (
                  <li key={p.id} className="flex items-center gap-4 p-4">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{p.name}</p>
                      <p className="text-xs text-slate-500">
                        Modifié le {new Date(p.updated_at).toLocaleString('fr-FR')}
                      </p>
                    </div>
                    <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {p.status}
                    </span>
                    <button
                      onClick={() => void open(p)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs hover:border-cyan-500 hover:text-cyan-500 dark:border-slate-700"
                    >
                      Ouvrir
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/60">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800">
              <h2 className="font-semibold">Activité récente</h2>
            </div>
            {activities === null ? (
              <div className="m-4 h-20 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
            ) : activities.length === 0 ? (
              <p className="p-4 text-sm text-slate-500">Aucune activité enregistrée.</p>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {activities.map((a) => (
                  <li key={a.id} className="flex items-center gap-3 p-3 text-sm">
                    <span className="w-36 shrink-0 font-medium">{actionLabel(a.action)}</span>
                    {a.project_name && (
                      <span className="w-32 shrink-0 truncate text-xs text-slate-500">{a.project_name}</span>
                    )}
                    <span className="min-w-0 flex-1 truncate font-mono text-xs text-slate-500">
                      {a.details}
                    </span>
                    <span className="shrink-0 text-xs text-slate-500">
                      {new Date(a.created_at).toLocaleString('fr-FR')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  )
}
