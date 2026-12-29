import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertTriangle, FolderOpen, FolderPlus, RefreshCw, Trash2 } from 'lucide-react'
import { api } from '../services/api'
import { useAppStore, type ProjectSummary } from '../store/useAppStore'

export default function MyProjects() {
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const activeProject = useAppStore((s) => s.activeProject)
  const setActiveProject = useAppStore((s) => s.setActiveProject)
  const navigate = useNavigate()

  const load = useCallback(() => {
    setError(null)
    api
      .listProjects()
      .then(setProjects)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Erreur inconnue'))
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

  const remove = async (p: ProjectSummary) => {
    if (!window.confirm(`Supprimer définitivement « ${p.name} » ? Le dossier workspace sera aussi supprimé.`)) {
      return
    }
    try {
      await api.deleteProject(p.id)
      if (activeProject?.id === p.id) setActiveProject(null)
      load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur inconnue')
    }
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">My Projects</h1>
          <p className="text-sm text-slate-500">Projets stockés en base SQLite locale.</p>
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
          <span>{error}</span>
          <button onClick={load} className="ml-auto underline">
            Réessayer
          </button>
        </div>
      )}

      {projects === null && !error && (
        <div className="h-40 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
      )}

      {projects !== null && projects.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 p-10 text-center dark:border-slate-800">
          <FolderOpen className="h-10 w-10 text-slate-400" />
          <p className="font-medium">Aucun projet</p>
          <p className="text-sm text-slate-500">Créez votre premier projet pour commencer.</p>
          <Link
            to="/projects/new"
            className="mt-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500"
          >
            Créer un projet
          </Link>
        </div>
      )}

      {projects !== null && projects.length > 0 && (
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/60">
          {projects.map((p) => (
            <li key={p.id} className="flex items-center gap-4 p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{p.name}</p>
                <p className="truncate text-xs text-slate-500">
                  {p.description || 'Sans description'} — modifié le{' '}
                  {new Date(p.updated_at).toLocaleString('fr-FR')}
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
              <button
                onClick={() => void remove(p)}
                title="Supprimer"
                className="rounded-lg p-2 text-slate-500 hover:bg-red-500/10 hover:text-red-500"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
