import { NavLink } from 'react-router-dom'
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { tabs } from '../navigation'
import { useAppStore } from '../store/useAppStore'

export default function Sidebar() {
  const collapsed = useAppStore((s) => s.sidebarCollapsed)
  const toggle = useAppStore((s) => s.toggleSidebar)

  return (
    <aside
      className={`flex shrink-0 flex-col border-r border-slate-200 bg-white transition-all dark:border-slate-800 dark:bg-slate-900/60 ${
        collapsed ? 'w-16' : 'w-60'
      }`}
    >
      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
        {tabs.map((tab) => (
          <NavLink
            key={tab.id}
            to={tab.path}
            end={tab.path === '/'}
            title={collapsed ? tab.label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                collapsed ? 'justify-center' : ''
              } ${
                isActive
                  ? 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400'
                  : 'text-slate-600 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-slate-800/60'
              }`
            }
          >
            <tab.icon className="h-4 w-4 shrink-0" />
            {!collapsed && <span className="truncate">{tab.label}</span>}
          </NavLink>
        ))}
      </nav>
      <button
        onClick={toggle}
        className="m-2 flex items-center justify-center gap-2 rounded-lg border border-slate-200 p-2 text-xs text-slate-500 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
      >
        {collapsed ? (
          <PanelLeftOpen className="h-4 w-4" />
        ) : (
          <>
            <PanelLeftClose className="h-4 w-4" />
            <span>Réduire</span>
          </>
        )}
      </button>
    </aside>
  )
}
