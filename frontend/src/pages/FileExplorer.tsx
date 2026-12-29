import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  File as FileIcon,
  FilePlus,
  Folder as FolderIcon,
  FolderOpen as FolderOpenIcon,
  FolderPlus,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
} from 'lucide-react'
import { api, type TreeNode } from '../services/api'
import { useAppStore } from '../store/useAppStore'

function countFiles(nodes: TreeNode[]): number {
  return nodes.reduce((acc, n) => acc + (n.type === 'file' ? 1 : countFiles(n.children ?? [])), 0)
}

interface RowProps {
  node: TreeNode
  depth: number
  expanded: Set<string>
  selectedPath: string | null
  onOpenFile: (node: TreeNode) => void
  onToggleFolder: (path: string) => void
  onRename: (node: TreeNode) => void
  onDelete: (node: TreeNode) => void
  onCreateInside: (node: TreeNode) => void
}

function TreeRow(props: RowProps) {
  const { node, depth, expanded, selectedPath } = props
  const isFolder = node.type === 'folder'
  const isExpanded = expanded.has(node.path)
  return (
    <>
      <div
        className={`flex items-center gap-0.5 rounded px-1 py-1 hover:bg-slate-200/60 dark:hover:bg-slate-800 ${
          selectedPath === node.path ? 'bg-cyan-500/10' : ''
        }`}
        style={{ paddingLeft: `${depth * 14 + 4}px` }}
      >
        <button
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
          onClick={() => (isFolder ? props.onToggleFolder(node.path) : props.onOpenFile(node))}
          title={node.path}
        >
          {isFolder ? (
            isExpanded ? (
              <FolderOpenIcon className="h-4 w-4 shrink-0 text-cyan-500" />
            ) : (
              <FolderIcon className="h-4 w-4 shrink-0 text-slate-400" />
            )
          ) : (
            <FileIcon className="h-4 w-4 shrink-0 text-slate-400" />
          )}
          <span className="truncate text-xs">{node.name}</span>
        </button>
        {isFolder && (
          <button
            onClick={() => props.onCreateInside(node)}
            title="Créer dans ce dossier"
            className="rounded p-1 text-slate-400 hover:text-cyan-500"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        )}
        <button
          onClick={() => props.onRename(node)}
          title="Renommer"
          className="rounded p-1 text-slate-400 hover:text-cyan-500"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => props.onDelete(node)}
          title="Supprimer"
          className="rounded p-1 text-slate-400 hover:text-red-500"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      {isFolder && isExpanded &&
        node.children?.map((child) => (
          <TreeRow key={child.path} {...props} node={child} depth={depth + 1} />
        ))}
    </>
  )
}

function CreateModal({
  parentPath,
  defaultType,
  onClose,
  onSubmit,
}: {
  parentPath: string
  defaultType: 'file' | 'folder'
  onClose: () => void
  onSubmit: (name: string, type: 'file' | 'folder') => Promise<void>
}) {
  const [name, setName] = useState('')
  const [type, setType] = useState<'file' | 'folder'>(defaultType)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    if (!name.trim()) {
      setError('Le nom est obligatoire.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await onSubmit(name.trim(), type)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur inconnue')
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-semibold">Nouvel élément</h3>
        <p className="mt-1 text-xs text-slate-500">Emplacement : {parentPath || 'racine du projet'}</p>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void submit()
          }}
          placeholder="Nom…"
          className="mt-3 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-cyan-500 dark:border-slate-700"
        />
        <div className="mt-3 flex gap-2">
          <button
            onClick={() => setType('file')}
            className={`rounded-lg px-3 py-1.5 text-xs ${type === 'file' ? 'bg-cyan-600 text-white' : 'border border-slate-300 dark:border-slate-700'}`}
          >
            Fichier
          </button>
          <button
            onClick={() => setType('folder')}
            className={`rounded-lg px-3 py-1.5 text-xs ${type === 'folder' ? 'bg-cyan-600 text-white' : 'border border-slate-300 dark:border-slate-700'}`}
          >
            Dossier
          </button>
        </div>
        {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm dark:border-slate-700"
          >
            Annuler
          </button>
          <button
            onClick={() => void submit()}
            disabled={busy}
            className="rounded-lg bg-cyan-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-40"
          >
            Créer
          </button>
        </div>
      </div>
    </div>
  )
}

function RenameModal({
  node,
  onClose,
  onSubmit,
}: {
  node: TreeNode
  onClose: () => void
  onSubmit: (newName: string) => Promise<void>
}) {
  const [value, setValue] = useState(node.name)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    if (!value.trim() || value.trim() === node.name) {
      onClose()
      return
    }
    setBusy(true)
    setError(null)
    try {
      await onSubmit(value.trim())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur inconnue')
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-semibold">Renommer</h3>
        <p className="mt-1 truncate font-mono text-xs text-slate-500">{node.path}</p>
        <input
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void submit()
          }}
          className="mt-3 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-cyan-500 dark:border-slate-700"
        />
        {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm dark:border-slate-700"
          >
            Annuler
          </button>
          <button
            onClick={() => void submit()}
            disabled={busy}
            className="rounded-lg bg-cyan-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-40"
          >
            Renommer
          </button>
        </div>
      </div>
    </div>
  )
}

export default function FileExplorer() {
  const activeProject = useAppStore((s) => s.activeProject)
  const setWorkspaceFileCount = useAppStore((s) => s.setWorkspaceFileCount)
  const projectId = activeProject?.id ?? null

  const [tree, setTree] = useState<TreeNode[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [selectedPath, setSelectedPath] = useState<string | null>(null)
  const [content, setContent] = useState('')
  const [dirty, setDirty] = useState(false)
  const [createTarget, setCreateTarget] = useState<{ parent: string; type: 'file' | 'folder' } | null>(null)
  const [renamingNode, setRenamingNode] = useState<TreeNode | null>(null)

  const load = useCallback(() => {
    if (projectId === null) return
    api
      .listTree(projectId)
      .then((nodes) => {
        setTree(nodes)
        setWorkspaceFileCount(countFiles(nodes))
        setError(null)
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Erreur inconnue'))
  }, [projectId, setWorkspaceFileCount])

  useEffect(() => {
    setTree(null)
    setSelectedPath(null)
    setContent('')
    setDirty(false)
    setExpanded(new Set())
    load()
  }, [load])

  const openFile = (node: TreeNode) => {
    if (projectId === null) return
    if (dirty && !window.confirm('Abandonner les modifications non enregistrées ?')) return
    api
      .readContent(projectId, node.path)
      .then((res) => {
        setSelectedPath(node.path)
        setContent(res.content)
        setDirty(false)
        setError(null)
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Erreur inconnue'))
  }

  const save = () => {
    if (projectId === null || selectedPath === null) return
    api
      .writeContent(projectId, selectedPath, content)
      .then(() => {
        setDirty(false)
        load()
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Erreur inconnue'))
  }

  const toggleFolder = (path: string) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })

  const submitCreate = async (name: string, type: 'file' | 'folder') => {
    if (projectId === null || createTarget === null) return
    await api.createNode(projectId, { name, type, parent: createTarget.parent })
    setCreateTarget(null)
    load()
  }

  const submitRename = async (newName: string) => {
    if (projectId === null || renamingNode === null) return
    const oldPath = renamingNode.path
    await api.renameNode(projectId, { path: oldPath, new_name: newName })
    if (selectedPath === oldPath || selectedPath?.startsWith(`${oldPath}/`)) {
      setSelectedPath(null)
      setContent('')
      setDirty(false)
    }
    setRenamingNode(null)
    load()
  }

  const removeNode = (node: TreeNode) => {
    if (projectId === null) return
    const label = node.type === 'folder' ? `« ${node.path} » et tout son contenu` : `« ${node.path} »`
    if (!window.confirm(`Supprimer définitivement ${label} ?`)) return
    api
      .deleteNode(projectId, node.path)
      .then(() => {
        if (selectedPath === node.path || selectedPath?.startsWith(`${node.path}/`)) {
          setSelectedPath(null)
          setContent('')
          setDirty(false)
        }
        load()
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Erreur inconnue'))
  }

  if (!activeProject || projectId === null) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
        <FolderOpenIcon className="h-10 w-10 text-slate-400" />
        <p className="font-medium">Aucun projet ouvert</p>
        <p className="text-sm text-slate-500">Ouvrez un projet depuis My Projects pour explorer ses fichiers.</p>
        <Link
          to="/projects"
          className="mt-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500"
        >
          Voir mes projets
        </Link>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-slate-200 p-3 dark:border-slate-800">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-semibold">{activeProject.name}</h1>
          <p className="text-xs text-slate-500">File Explorer — arborescence réelle du workspace local</p>
        </div>
        <button
          onClick={() => setCreateTarget({ parent: '', type: 'file' })}
          className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs hover:border-cyan-500 hover:text-cyan-500 dark:border-slate-700"
        >
          <FilePlus className="h-3.5 w-3.5" />
          Fichier
        </button>
        <button
          onClick={() => setCreateTarget({ parent: '', type: 'folder' })}
          className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs hover:border-cyan-500 hover:text-cyan-500 dark:border-slate-700"
        >
          <FolderPlus className="h-3.5 w-3.5" />
          Dossier
        </button>
        <button
          onClick={load}
          title="Actualiser"
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-800"
        >
          <RefreshCw className="h-4 w-4" />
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
        <div className="w-72 shrink-0 overflow-y-auto border-r border-slate-200 p-2 dark:border-slate-800">
          {tree === null ? (
            <div className="h-40 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
          ) : tree.length === 0 ? (
            <p className="p-4 text-xs text-slate-500">
              Dossier vide. Créez un fichier ou un dossier avec les boutons ci-dessus.
            </p>
          ) : (
            tree.map((node) => (
              <TreeRow
                key={node.path}
                node={node}
                depth={0}
                expanded={expanded}
                selectedPath={selectedPath}
                onOpenFile={openFile}
                onToggleFolder={toggleFolder}
                onRename={setRenamingNode}
                onDelete={removeNode}
                onCreateInside={(n) => setCreateTarget({ parent: n.path, type: 'folder' })}
              />
            ))
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          {selectedPath ? (
            <>
              <div className="flex items-center gap-2 border-b border-slate-200 p-2 dark:border-slate-800">
                <span className="min-w-0 flex-1 truncate font-mono text-xs">{selectedPath}</span>
                {dirty && <span className="text-[10px] text-amber-500">modifié non enregistré</span>}
                <button
                  onClick={save}
                  disabled={!dirty}
                  className="flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-cyan-500 disabled:opacity-40"
                >
                  <Save className="h-3.5 w-3.5" />
                  Enregistrer
                </button>
                <button
                  onClick={() => {
                    if (dirty && !window.confirm('Abandonner les modifications non enregistrées ?')) return
                    setSelectedPath(null)
                    setContent('')
                    setDirty(false)
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                  Fermer
                </button>
              </div>
              <textarea
                value={content}
                onChange={(e) => {
                  setContent(e.target.value)
                  setDirty(true)
                }}
                spellCheck={false}
                className="min-h-0 flex-1 resize-none bg-transparent p-3 font-mono text-xs leading-relaxed outline-none"
              />
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-slate-500">
              Sélectionnez un fichier pour le lire et le modifier.
              <br />
              Les suppressions demandent une confirmation ; les chemins hors projet sont bloqués.
            </div>
          )}
        </div>
      </div>

      {createTarget && (
        <CreateModal
          parentPath={createTarget.parent}
          defaultType={createTarget.type}
          onClose={() => setCreateTarget(null)}
          onSubmit={submitCreate}
        />
      )}
      {renamingNode && (
        <RenameModal node={renamingNode} onClose={() => setRenamingNode(null)} onSubmit={submitRename} />
      )}
    </div>
  )
}
