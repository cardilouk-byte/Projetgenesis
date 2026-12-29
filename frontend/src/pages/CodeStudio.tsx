import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, Code2, FolderOpen, Save, X } from 'lucide-react'
import { Editor } from '../monacoSetup'
import { api, type TreeNode } from '../services/api'
import { useAppStore } from '../store/useAppStore'

const languageByExtension: Record<string, string> = {
  ts: 'typescript',
  tsx: 'typescript',
  js: 'javascript',
  jsx: 'javascript',
  py: 'python',
  json: 'json',
  css: 'css',
  html: 'html',
  sql: 'sql',
  md: 'markdown',
}

function languageOf(path: string): string {
  const ext = path.split('.').pop() ?? ''
  return languageByExtension[ext] ?? 'plaintext'
}

function flattenFiles(nodes: TreeNode[]): TreeNode[] {
  return nodes.flatMap((n) => (n.type === 'file' ? [n] : flattenFiles(n.children ?? [])))
}

export default function CodeStudio() {
  const activeProject = useAppStore((s) => s.activeProject)
  const theme = useAppStore((s) => s.theme)
  const projectId = activeProject?.id ?? null

  const [files, setFiles] = useState<TreeNode[]>([])
  const [tabs, setTabs] = useState<string[]>([])
  const [activePath, setActivePath] = useState<string | null>(null)
  const [contents, setContents] = useState<Record<string, string>>({})
  const [dirty, setDirty] = useState<Set<string>>(new Set())
  const [error, setError] = useState<string | null>(null)

  const loadFiles = useCallback(() => {
    if (projectId === null) return
    api
      .listTree(projectId)
      .then((nodes) => setFiles(flattenFiles(nodes)))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Erreur inconnue'))
  }, [projectId])

  useEffect(() => {
    setTabs([])
    setActivePath(null)
    setContents({})
    setDirty(new Set())
    loadFiles()
  }, [loadFiles])

  const openFile = (path: string) => {
    if (projectId === null) return
    if (contents[path] !== undefined) {
      setActivePath(path)
      return
    }
    api
      .readContent(projectId, path)
      .then((res) => {
        setContents((prev) => ({ ...prev, [path]: res.content }))
        setTabs((prev) => (prev.includes(path) ? prev : [...prev, path]))
        setActivePath(path)
        setError(null)
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Erreur inconnue'))
  }

  const closeTab = (path: string) => {
    if (dirty.has(path) && !window.confirm(`Fermer « ${path} » avec des modifications non enregistrées ?`)) {
      return
    }
    const remaining = tabs.filter((p) => p !== path)
    setTabs(remaining)
    if (activePath === path) setActivePath(remaining[0] ?? null)
  }

  const save = () => {
    if (projectId === null || activePath === null) return
    api
      .writeContent(projectId, activePath, contents[activePath] ?? '')
      .then(() => {
        setDirty((prev) => {
          const next = new Set(prev)
          next.delete(activePath)
          return next
        })
        loadFiles()
        setError(null)
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Erreur inconnue'))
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
        <Code2 className="h-5 w-5 text-cyan-500" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-semibold">Code Studio — {activeProject.name}</h1>
          <p className="text-xs text-slate-500">Éditeur Monaco réel — coloration syntaxique, multi-onglets</p>
        </div>
        <button
          onClick={loadFiles}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700"
        >
          Actualiser la liste
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 border-b border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-500">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span className="min-w-0 flex-1 truncate">{error}</span>
          <button onClick={() => setError(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        <div className="w-56 shrink-0 overflow-y-auto border-r border-slate-200 p-2 dark:border-slate-800">
          <p className="px-2 py-1 text-[10px] uppercase tracking-wide text-slate-500">Fichiers du projet</p>
          {files.length === 0 ? (
            <p className="p-2 text-xs text-slate-500">Aucun fichier — créez-en un dans File Explorer.</p>
          ) : (
            files.map((f) => (
              <button
                key={f.path}
                onClick={() => openFile(f.path)}
                title={f.path}
                className={`block w-full truncate rounded px-2 py-1.5 text-left font-mono text-xs hover:bg-slate-200/60 dark:hover:bg-slate-800 ${
                  activePath === f.path ? 'bg-cyan-500/10 text-cyan-500' : ''
                }`}
              >
                {f.path}
              </button>
            ))
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          {activePath ? (
            <>
              <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 p-1 dark:border-slate-800">
                {tabs.map((path) => (
                  <div
                    key={path}
                    className={`flex items-center rounded-t ${activePath === path ? 'bg-slate-200 dark:bg-slate-800' : ''}`}
                  >
                    <button
                      onClick={() => setActivePath(path)}
                      className="px-3 py-1.5 font-mono text-xs"
                      title={path}
                    >
                      {path.split('/').pop()}
                      {dirty.has(path) ? ' •' : ''}
                    </button>
                    <button
                      onClick={() => closeTab(path)}
                      title="Fermer l'onglet"
                      className="px-1 text-slate-400 hover:text-red-500"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                <button
                  onClick={save}
                  disabled={!dirty.has(activePath)}
                  className="ml-auto flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-cyan-500 disabled:opacity-40"
                >
                  <Save className="h-3.5 w-3.5" />
                  Enregistrer
                </button>
              </div>
              <div className="min-h-0 flex-1">
                <Editor
                  height="100%"
                  language={languageOf(activePath)}
                  value={contents[activePath] ?? ''}
                  onChange={(value) => {
                    if (value === undefined || activePath === null) return
                    setContents((prev) => ({ ...prev, [activePath]: value }))
                    setDirty((prev) => new Set(prev).add(activePath))
                  }}
                  theme={theme === 'dark' ? 'vs-dark' : 'light'}
                  options={{ minimap: { enabled: false }, fontSize: 13, automaticLayout: true }}
                />
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-slate-500">
              Sélectionnez un fichier dans la liste pour l'editer avec Monaco Editor.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
