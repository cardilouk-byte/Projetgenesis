import { useEffect, useState, type ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, Database, RefreshCw, type LucideIcon } from 'lucide-react'
import type { Health } from '../services/api'
import { useAppStore } from '../store/useAppStore'

function Item({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <Icon className="h-3.5 w-3.5" />
      {children}
    </span>
  )
}

function useUptime() {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const interval = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(interval)
  }, [])
  return seconds
}

interface Props {
  health: Health | null
  healthError: string | null
  onRetry: () => void
}

export default function StatusBar({ health, healthError, onRetry }: Props) {
  const seconds = useUptime()
  const fileCount = useAppStore((s) => s.workspaceFileCount)
  const memory = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory
  const mem = memory ? `${(memory.usedJSHeapSize / 1048576).toFixed(0)} Mo` : '—'

  return (
    <footer className="flex h-7 shrink-0 items-center gap-4 overflow-x-auto border-t border-slate-200 bg-white px-3 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
      {health ? (
        <Item icon={CheckCircle2}>API en ligne</Item>
      ) : (
        <button onClick={onRetry} title={healthError ?? 'API hors ligne — cliquer pour réessayer'} className="flex items-center gap-1.5 text-red-500">
          <AlertTriangle className="h-3.5 w-3.5" />
          API hors ligne
          <RefreshCw className="h-3 w-3" />
        </button>
      )}
      <Item icon={Database}>{health ? `DB: ${health.database}` : 'DB: —'}</Item>
      <span>Phase 1/6</span>
      <span>Fichiers : {fileCount ?? '—'}</span>
      <span>Erreurs : —</span>
      <span>Tests : —</span>
      <span>Mémoire : {mem}</span>
      <span className="ml-auto">Uptime : {seconds}s</span>
      <span>{health?.version ?? 'v0.1.0'}</span>
    </footer>
  )
}
