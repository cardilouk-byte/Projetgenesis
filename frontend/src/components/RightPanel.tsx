import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, Bot, SendHorizontal, Square } from 'lucide-react'
import { api, type AIProvidersStatus } from '../services/api'

interface Msg {
  role: 'user' | 'assistant'
  content: string
}

const suggestions = ['Analyser mon idée', 'Générer le cahier des charges', 'Proposer une architecture']

export default function RightPanel() {
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: 'assistant',
      content:
        "Bonjour ! Je suis Genesis AI. Décrivez votre idée ou posez une question : les réponses sont générées par le modèle IA configuré (Ollama local par défaut).",
    },
  ])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [status, setStatus] = useState<AIProvidersStatus | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const refreshStatus = useCallback(() => {
    api.aiProviders().then(setStatus).catch(() => setStatus(null))
  }, [])

  useEffect(() => {
    refreshStatus()
  }, [refreshStatus])

  const appendChunk = (chunk: string) =>
    setMessages((prev) => {
      const copy = [...prev]
      const last = copy[copy.length - 1]
      if (last?.role === 'assistant') {
        copy[copy.length - 1] = { ...last, content: last.content + chunk }
      }
      return copy
    })

  const send = async () => {
    const text = input.trim()
    if (!text || streaming) return
    const history = messages.map((m) => ({ role: m.role, content: m.content }))
    setMessages([...messages, { role: 'user', content: text }, { role: 'assistant', content: '' }])
    setInput('')
    setStreaming(true)
    const controller = new AbortController()
    abortRef.current = controller
    try {
      await api.chat(text, history, appendChunk, controller.signal)
      setMessages((prev) => {
        const last = prev[prev.length - 1]
        if (last?.role === 'assistant' && last.content === '') {
          return [...prev.slice(0, -1), { role: 'assistant', content: '(réponse vide du modèle)' }]
        }
        return prev
      })
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return
      const message = e instanceof Error ? e.message : 'Erreur inconnue'
      setMessages((prev) => {
        const copy = [...prev]
        const last = copy[copy.length - 1]
        if (last?.role === 'assistant' && last.content === '') {
          copy[copy.length - 1] = { role: 'assistant', content: `Erreur : ${message}` }
        } else {
          copy.push({ role: 'assistant', content: `Erreur : ${message}` })
        }
        return copy
      })
    } finally {
      setStreaming(false)
      abortRef.current = null
    }
  }

  const active = status?.active
  const reachable = active?.reachable ?? false

  return (
    <aside className="flex w-80 shrink-0 flex-col border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/60">
      <div className="flex items-center gap-3 border-b border-slate-200 p-3 dark:border-slate-800">
        <div className="relative">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-cyan-500/15">
            <Bot className={`h-5 w-5 text-cyan-500 ${streaming ? 'animate-pulse' : ''}`} />
          </div>
          <span
            className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-slate-900 ${
              active ? (reachable ? 'bg-emerald-500' : 'bg-amber-400') : 'bg-slate-400'
            }`}
          />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold">Genesis AI</p>
          <p className="truncate text-[10px] text-slate-500">
            {active
              ? reachable
                ? `Connecté : ${active.provider}${active.model_configured ? ` / ${active.model_configured}` : ' (modèle auto)'}`
                : `Injoignable : ${active.provider}`
              : 'Détection du provider…'}
          </p>
        </div>
      </div>

      {active && !reachable && (
        <div className="flex items-start gap-2 border-b border-amber-500/30 bg-amber-500/10 p-2 text-[11px] text-amber-600 dark:text-amber-400">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span className="min-w-0 flex-1">
            {active.error}
            <Link to="/settings" className="ml-1 underline">
              Ouvrir Settings
            </Link>
          </span>
        </div>
      )}

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-cyan-600 text-white'
                  : 'bg-slate-200/70 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {msg.content === '' && streaming ? (
                <span className="animate-pulse">Génération…</span>
              ) : (
                msg.content
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-1 px-3 pb-2">
        {suggestions.map((s) => (
          <button
            key={s}
            onClick={() => setInput(s)}
            className="rounded-full border border-slate-300 px-2 py-1 text-[10px] text-slate-500 hover:border-cyan-500 hover:text-cyan-500 dark:border-slate-700 dark:text-slate-400"
          >
            {s}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2 border-t border-slate-200 p-3 dark:border-slate-800">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void send()
          }}
          placeholder="Message pour Genesis AI…"
          className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs outline-none focus:border-cyan-500 dark:border-slate-700"
        />
        {streaming ? (
          <button
            onClick={() => abortRef.current?.abort()}
            title="Arrêter la génération"
            className="rounded-lg bg-red-500/90 p-2 text-white hover:bg-red-500"
          >
            <Square className="h-4 w-4" />
          </button>
        ) : (
          <button
            onClick={() => void send()}
            disabled={!input.trim()}
            title="Envoyer"
            className="rounded-lg bg-cyan-600 p-2 text-white hover:bg-cyan-500 disabled:opacity-40"
          >
            <SendHorizontal className="h-4 w-4" />
          </button>
        )}
      </div>
      <p className="px-3 pb-2 text-[10px] text-slate-500">
        Stream via l'URL configurée (Ollama local par défaut). Historique : session en cours.
      </p>
    </aside>
  )
}
