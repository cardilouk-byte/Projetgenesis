import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, FolderPlus } from 'lucide-react'
import { api } from '../services/api'
import { useAppStore } from '../store/useAppStore'

export default function NewProject() {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const setActiveProject = useAppStore((s) => s.setActiveProject)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Le nom du projet est obligatoire.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const project = await api.createProject({ name: name.trim(), description: description.trim() })
      setActiveProject(project)
      navigate('/projects')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6">
      <div>
        <Link to="/projects" className="flex items-center gap-2 text-sm text-slate-500 hover:text-cyan-500">
          <ArrowLeft className="h-4 w-4" />
          Retour aux projets
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">New Project</h1>
        <p className="text-sm text-slate-500">
          Le projet est créé en base SQLite et son dossier est créé dans le workspace local.
        </p>
      </div>

      <form onSubmit={submit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/60">
        <div>
          <label htmlFor="name" className="mb-1 block text-sm font-medium">
            Nom du projet *
          </label>
          <input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex : Gestion scolaire"
            className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-cyan-500 dark:border-slate-700"
          />
        </div>
        <div>
          <label htmlFor="description" className="mb-1 block text-sm font-medium">
            Description
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            placeholder="Décrivez l'objectif du projet…"
            className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-cyan-500 dark:border-slate-700"
          />
        </div>

        <p className="rounded-lg bg-slate-100 p-3 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          Options avancées (stack technique, base de données, mode local/cloud, analyse par IA) :
          disponibles en phases 2 et 3. Aucun champ décoratif n'est affiché tant qu'il n'est pas fonctionnel.
        </p>

        {error && <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">{error}</p>}

        <div className="flex justify-end gap-2">
          <Link
            to="/projects"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-600 hover:bg-slate-200/60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Annuler
          </Link>
          <button
            type="submit"
            disabled={busy}
            className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-40"
          >
            <FolderPlus className="h-4 w-4" />
            {busy ? 'Création…' : 'Créer le projet'}
          </button>
        </div>
      </form>
    </div>
  )
}
