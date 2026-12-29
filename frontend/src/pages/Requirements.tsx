import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { Download, FileText } from 'lucide-react'
import { api } from '../services/api'
import { downloadMarkdown } from '../services/export'

export default function Requirements() {
  const [idea, setIdea] = useState('')
  const [result, setResult] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const generate = async () => {
    if (!idea.trim() || loading) return
    setLoading(true)
    setError(null)
    setResult('')
    try {
      await api.generateRequirements(idea.trim(), (chunk) => setResult((r) => r + chunk))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur inconnue')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold">
          <FileText className="h-6 w-6 text-cyan-500" />
          Requirements — Cahier des charges
        </h1>
        <p className="text-sm text-slate-500">
          Générez automatiquement un cahier des charges complet à partir de votre idée.
        </p>
      </div>

      <textarea
        value={idea}
        onChange={(e) => setIdea(e.target.value)}
        rows={4}
        placeholder="Décrivez l'application à spécifier…"
        className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-900/60"
      />

      <div className="flex gap-2">
        <button
          onClick={() => void generate()}
          disabled={!idea.trim() || loading}
          className="rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-40"
        >
          {loading ? 'Génération en cours…' : 'Générer le cahier des charges'}
        </button>
        {result && !loading && (
          <button
            onClick={() => downloadMarkdown('cahier-des-charges.md', result)}
            className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm dark:border-slate-700"
          >
            <Download className="h-4 w-4" />
            Exporter en Markdown
          </button>
        )}
      </div>

      {error && (
        <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">
          {error} — vérifiez la configuration IA dans Settings et que Ollama est démarré.
        </p>
      )}

      {loading && !result && <p className="text-sm text-slate-500">Génération en cours…</p>}

      {result && (
        <div className="prose prose-sm max-w-none rounded-xl border border-slate-200 bg-white p-5 dark:prose-invert dark:border-slate-800 dark:bg-slate-900/60">
          <ReactMarkdown>{result}</ReactMarkdown>
        </div>
      )}

      {!result && !loading && !error && (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
          Le document généré (15 sections) apparaîtra ici. Export PDF/DOCX : phase suivante.
        </p>
      )}
    </div>
  )
}
