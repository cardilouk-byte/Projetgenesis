import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { Brain, Download } from 'lucide-react'
import { api } from '../services/api'
import { downloadMarkdown } from '../services/export'

export default function AiArchitect() {
  const [idea, setIdea] = useState('')
  const [result, setResult] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const analyze = async () => {
    if (!idea.trim() || loading) return
    setLoading(true)
    setError(null)
    setResult('')
    try {
      await api.analyzeIdea(idea.trim(), (chunk) => setResult((r) => r + chunk))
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
          <Brain className="h-6 w-6 text-cyan-500" />
          AI Architect
        </h1>
        <p className="text-sm text-slate-500">
          Décrivez une idée : l'IA génère une analyse technique structurée, en streaming local.
        </p>
      </div>

      <textarea
        value={idea}
        onChange={(e) => setIdea(e.target.value)}
        rows={4}
        placeholder="Ex : Je veux une application de gestion scolaire avec élèves, enseignants, notes, absences, finances et portail parents."
        className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-900/60"
      />

      <div className="flex gap-2">
        <button
          onClick={() => void analyze()}
          disabled={!idea.trim() || loading}
          className="rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-40"
        >
          {loading ? 'Analyse en cours…' : "Analyser l'idée"}
        </button>
        {result && !loading && (
          <button
            onClick={() => downloadMarkdown('analyse-architecture.md', result)}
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
          L'analyse apparaîtra ici, section par section, au fil de la génération.
        </p>
      )}
    </div>
  )
}
