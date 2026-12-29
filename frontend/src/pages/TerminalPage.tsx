import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, FolderOpen, Play, SquareTerminal } from 'lucide-react'
import { api } from '../services/api'
import { useAppStore } from '../store/useAppStore'

interface HistoryEntry {
  command: string
  exit_code: number | null
  output: string
}

export default function TerminalPage() {
  const activeProject = useAppStore((s) => s.activeProject)
  const projectId = activeProject?.id ?? null
  const [command, setCommand] = useState('')
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [pendingConfirm, setPendingConfirm] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [running, setRunning] = useState(false)

  const run = async (cmd: string, confirmed = false) => {
    if (projectId === null || !cmd.trim() || running) return
    setRunning(true)
    setError(null)
    try {
      const res = await api.terminalExec(projectId, cmd, confirmed)
      if (res.need_confirmation) {
        setPendingConfirm(cmd)
        return
      }
      setPendingConfirm(null)
      setHistory((h) => [{ command: cmd, exit_code: res.exit_code, output: res.output }, ...h])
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
        <SquareTerminal className="h-5 w-5 text-cyan-500" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-semibold">Terminal — {activeProject.name}</h1>
          <p className="text-xs text-slate-500">
            Exécution dans le dossier workspace du projet (timeout 30s). Commandes système bloquées,
            destructive avec confirmation. Filtre best-effort, pas un sandbox complet.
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

      {pendingConfirm && (
        <div className="flex items-center gap-3 border-b border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-600 dark:text-amber-400">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span className="min-w-0 flex-1">
            Commande potentiellement destructive : <code className="font-mono">{pendingConfirm}</code>. Exécuter ?
          </span>
          <button onClick={() => void run(pendingConfirm, true)} className="rounded bg-amber-500 px-3 py-1 font-medium text-black">
            Confirmer
          </button>
          <button onClick={() => setPendingConfirm(null)} className="rounded border border-amber-500/50 px-3 py-1">
            Annuler
          </button>
        </div>
      )}

      <div className="flex items-center gap-2 border-b border-slate-200 p-3 dark:border-slate-800">
        <span className="font-mono text-sm text-cyan-500">$</span>
        <input
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void run(command)
          }}
          placeholder="Ex : python --version, npm install, pytest"
          className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-transparent px-3 py-2 font-mono text-sm outline-none focus:border-cyan-500 dark:border-slate-700"
        />
        <button
          onClick={() => void run(command)}
          disabled={running || !command.trim()}
          className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-40"
        >
          <Play className="h-4 w-4" />
          {running ? 'Exécution…' : 'Exécuter'}
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {history.length === 0 ? (
          <p className="text-sm text-slate-500">Aucun commande exécutée dans cette session.</p>
        ) : (
          <div className="space-y-3">
            {history.map((entry, i) => (
              <div key={i} className="rounded-lg border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-1.5 dark:border-slate-800">
                  <span className="font-mono text-xs text-cyan-500">$ {entry.command}</span>
                  <span className={`ml-auto text-[10px] ${entry.exit_code === 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                    exit {entry.exit_code}
                  </span>
                </div>
                <pre className="max-h-48 overflow-auto whitespace-pre-wrap p-3 font-mono text-xs">
                  {entry.output || '(aucune sortie)'}
                </pre>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
