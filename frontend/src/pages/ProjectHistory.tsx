import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, History, RefreshCw } from 'lucide-react'
import { actionLabel } from '../activityLabels'
import { api, type Activity } from '../services/api'
import { useAppStore } from '../store/useAppStore'

export default function ProjectHistory() {
  const activeProject = useAppStore((s) => s.activeProject)
  const [activities, setActivities] = useState<Activity[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(() => {
    setError(null)
    const request = activeProject
      ? api.listProjectActivities(activeProject.id)
      : api.listActivities(100)
    request
      .then(setActivities)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Erreur inconnue'))
  }, [activeProject])

  useEffect(() => {
    setActivities(null)
    load()
  }, [load])

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Project History</h1>
          <p className="text-sm text-slate-500">
            {activeProject
              ? `Journal des activités de « ${activeProject.name} ».`
              : 'Activité récente globale — ouvrez un projet pour filtrer son journal.'}
          </p>
        </div>
        <button
          onClick={load}
          className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-600 hover:bg-slate-200/60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RefreshCw className="h-4 w-4" />
          Actualiser
        </button>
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

      {activities === null && !error && (
        <div className="h-40 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
      )}

      {activities !== null && activities.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 p-10 text-center dark:border-slate-800">
          <History className="h-10 w-10 text-slate-400" />
          <p className="font-medium">Aucune activité enregistrée</p>
          <p className="text-sm text-slate-500">
            Les créations, ouvertures et modifications de fichiers apparaîtront ici.
          </p>
        </div>
      )}

      {activities !== null && activities.length > 0 && (
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/60">
          {activities.map((a) => (
            <li key={a.id} className="flex items-center gap-4 p-3">
              <History className="h-4 w-4 shrink-0 text-slate-400" />
              <div className="min-w-0 flex-1">
                <p className="text-sm">
                  <span className="font-medium">{actionLabel(a.action)}</span>
                  {a.project_name && <span className="text-slate-500"> — {a.project_name}</span>}
                </p>
                {a.details && (
                  <p className="truncate font-mono text-xs text-slate-500">{a.details}</p>
                )}
              </div>
              <span className="shrink-0 text-xs text-slate-500">
                {new Date(a.created_at).toLocaleString('fr-FR')}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
