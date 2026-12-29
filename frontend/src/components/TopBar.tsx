import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCurrentWindow } from '@tauri-apps/api/window'
import {
  Bell,
  FolderOpen,
  Minus,
  Moon,
  Settings,
  Sparkles,
  Square,
  Sun,
  User,
  X,
} from 'lucide-react'
import type { Health } from '../services/api'
import { useAppStore } from '../store/useAppStore'

export default function TopBar({ health }: { health: Health | null }) {
  const theme = useAppStore((s) => s.theme)
  const toggleTheme = useAppStore((s) => s.toggleTheme)
  const activeProject = useAppStore((s) => s.activeProject)
  const navigate = useNavigate()
  const [openMenu, setOpenMenu] = useState<'notifications' | 'account' | null>(null)

  const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
  const windowApi = isTauri ? getCurrentWindow() : null

  const aiLabel = health ? (health.ai === 'unconfigured' ? 'IA non configurée' : 'IA en ligne') : 'IA —'
  const aiColor = health ? (health.ai === 'unconfigured' ? 'bg-amber-400' : 'bg-emerald-400') : 'bg-slate-500'

  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b border-slate-200 bg-white/80 px-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/60">
      <div className="flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600">
          <Sparkles className="h-4 w-4 text-white" />
        </div>
        <div className="leading-tight">
          <p className="text-sm font-semibold tracking-wide">PROJECT GENESIS</p>
          <p className="hidden text-[10px] text-slate-500 lg:block">Autonomous AI Software Factory</p>
        </div>
        <span className="rounded-full border border-slate-300 px-2 py-0.5 text-[10px] text-slate-500 dark:border-slate-700 dark:text-slate-400">
          {health?.version ?? 'v0.1.0'}
        </span>
      </div>

      <div className="mx-2 hidden items-center gap-2 rounded-lg border border-slate-200 px-3 py-1 text-xs text-slate-600 md:flex dark:border-slate-700 dark:text-slate-300">
        <FolderOpen className="h-3.5 w-3.5" />
        <span className="max-w-48 truncate">{activeProject ? activeProject.name : 'Aucun projet actif'}</span>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <span className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <span className={`h-2 w-2 rounded-full ${aiColor}`} />
          {aiLabel}
        </span>
        <span
          className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400"
          title="Stockage local — cloud non configuré"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Local
        </span>

        <button
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Mode clair' : 'Mode sombre'}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === 'notifications' ? null : 'notifications')}
            title="Notifications"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <Bell className="h-4 w-4" />
          </button>
          {openMenu === 'notifications' && (
            <div className="absolute right-0 z-50 mt-2 w-64 rounded-lg border border-slate-200 bg-white p-3 text-sm shadow-lg dark:border-slate-700 dark:bg-slate-900">
              <p className="font-medium">Notifications</p>
              <p className="mt-1 text-xs text-slate-500">Aucune notification pour le moment.</p>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === 'account' ? null : 'account')}
            title="Compte"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <User className="h-4 w-4" />
          </button>
          {openMenu === 'account' && (
            <div className="absolute right-0 z-50 mt-2 w-64 rounded-lg border border-slate-200 bg-white p-3 text-sm shadow-lg dark:border-slate-700 dark:bg-slate-900">
              <p className="font-medium">Compte local</p>
              <p className="mt-1 text-xs text-slate-500">
                Aucun compte connecté — les données restent sur cette machine.
              </p>
            </div>
          )}
        </div>

        <button
          onClick={() => navigate('/settings')}
          title="Paramètres"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <Settings className="h-4 w-4" />
        </button>

        {windowApi && (
          <div className="ml-1 flex items-center gap-1 border-l border-slate-200 pl-2 dark:border-slate-700">
            <button
              onClick={() => void windowApi.minimize()}
              title="Réduire"
              className="rounded p-1 text-slate-500 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => void windowApi.toggleMaximize()}
              title="Maximiser"
              className="rounded p-1 text-slate-500 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <Square className="h-3 w-3" />
            </button>
            <button
              onClick={() => void windowApi.close()}
              title="Fermer"
              className="rounded p-1 text-slate-500 hover:bg-red-500/10 hover:text-red-500 dark:text-slate-400"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
