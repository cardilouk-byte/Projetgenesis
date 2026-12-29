import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, Database, FolderOpen, Play, RefreshCw } from 'lucide-react'
import { api, type DbQueryResult } from '../services/api'
import { useAppStore } from '../store/useAppStore'

export default function DatabaseStudio() {
  const activeProject = useAppStore((s) => s.activeProject)
  const projectId = activeProject?.id ?? null
  const [database, setDatabase] = useState('app.db')
  const [query, setQuery] = useState('SELECT * FROM sqlite_master;')
  const [result, setResult] = useState<DbQueryResult | null>(null)
  const [tables, setTables] = useState<{ name: string; sql: string }[]>([])
  const [error, setError] = useState<string | null>(null)
  const [running, setRunning] = useState(false)

  const loadTables = () => {
    if (projectId === null) return
    api
      .dbTables(projectId, database)
      .then((res) => {
        setTables(res.tables)
        setError(null)
      })
      .catch((e: unknown) => {
        setTables([])
        setError(e instanceof Error ? e.message : 'Erreur inconnue')
      })
  }

  const execute = async () => {
    if (projectId === null || !query.trim() || running) return
    setRunning(true)
    setError(null)
    try {
      const res = await api.dbQuery(projectId, database, query)
      setResult(res)
      loadTables()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur inconnue')
    } finally {
      setRunning(false)
    }
  }

  if (!activeProject || projectId === null) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
        <FolderOpen className="h-10 w-10 text-slate-400" />
        <p className="font-medium">Aucun projet ouvert</p>
        <Link to="/projects" className="mt-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500">
          Voir mes projets
        </Link>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-slate-200 p-3 dark:border-slate-800">
        <Database className="h-5 w-5 text-cyan-500" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-semibold">Database Studio — {activeProject.name}</h1>
          <p className="text-xs text-slate-500">
            SQLite dans le workspace projet — une requête à la fois, 200 lignes max, base créée si absente.
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 border-b border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-500">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span className="min-w-0 flex-1">{error}</span>
          <button onClick={() => setError(null)}>Fermer</button>
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        <div className="w-64 shrink-0 space-y-3 overflow-y-auto border-r border-slate-200 p-3 dark:border-slate-800">
          <label htmlFor="db" className="block text-xs font-medium">Fichier de base (.db)</label>
          <input
            id="db"
            value={database}
            onChange={(e) => setDatabase(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 font-mono text-xs outline-none focus:border-cyan-500 dark:border-slate-700"
          />
          <button
            onClick={loadTables}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Charger les tables
          </button>
          <div>
            <p className="mb-1 text-[10px] uppercase tracking-wide text-slate-500">Tables ({tables.length})</p>
            {tables.length === 0 ? (
              <p className="text-xs text-slate-500">Aucune table chargée.</p>
            ) : (
              <ul className="space-y-1">
                {tables.map((t) => (
                  <li key={t.name} title={t.sql ?? ''} className="rounded bg-slate-100 px-2 py-1 font-mono text-xs dark:bg-slate-800">
                    {t.name}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="border-b border-slate-200 p-3 dark:border-slate-800">
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              rows={3}
              spellCheck={false}
              placeholder="SELECT * FROM ma_table;"
              className="w-full rounded-lg border border-slate-300 bg-transparent p-3 font-mono text-sm outline-none focus:border-cyan-500 dark:border-slate-700"
            />
            <button
              onClick={() => void execute()}
              disabled={running || !query.trim()}
              className="mt-2 flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-40"
            >
              <Play className="h-4 w-4" />
              {running ? 'Exécution…' : 'Exécuter la requête'}
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-auto p-3">
            {result === null ? (
              <p className="text-sm text-slate-500">Les résultats apparaîtront ici.</p>
            ) : result.columns.length > 0 ? (
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr>
                    {result.columns.map((c) => (
                      <th key={c} className="border border-slate-300 bg-slate-100 px-2 py-1 text-left dark:border-slate-700 dark:bg-slate-800">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((row, i) => (
                    <tr key={i}>
                      {row.map((cell, j) => (
                        <td key={j} className="border border-slate-300 px-2 py-1 font-mono dark:border-slate-700">
                          {String(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-sm text-emerald-500">
                Requête exécutée — {result.rowcount} ligne(s) affectée(s).
              </p>
            )}
            {result && result.columns.length > 0 && (
              <p className="mt-2 text-[10px] text-slate-500">{result.rowcount} ligne(s) affichée(s) (max 200).</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
