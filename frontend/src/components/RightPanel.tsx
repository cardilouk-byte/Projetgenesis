import { useState } from 'react'
import { Bot, SendHorizontal } from 'lucide-react'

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
        "Bonjour ! Je suis Genesis AI. Le moteur IA local (Ollama) sera branché en phase 3 : je ne simule pour l'instant aucune réponse intelligente.",
    },
  ])
  const [input, setInput] = useState('')

  const send = () => {
    const text = input.trim()
    if (!text) return
    setMessages((m) => [...m, { role: 'user', content: text }])
    setInput('')
    setMessages((m) => [
      ...m,
      {
        role: 'assistant',
        content: "Moteur IA non connecté (phase 3). Votre message est conservé dans l'historique de session.",
      },
    ])
  }

  return (
    <aside className="flex w-80 shrink-0 flex-col border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/60">
      <div className="flex items-center gap-3 border-b border-slate-200 p-3 dark:border-slate-800">
        <div className="relative">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-cyan-500/15">
            <Bot className="h-5 w-5 animate-pulse text-cyan-500" />
          </div>
          <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-cyan-400/20" />
        </div>
        <div>
          <p className="text-sm font-semibold">Genesis AI</p>
          <p className="text-[10px] text-slate-500">Phase 3 — moteur non connecté</p>
        </div>
      </div>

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
              {msg.content}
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
            if (e.key === 'Enter') send()
          }}
          placeholder="Message pour Genesis AI…"
          className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs outline-none focus:border-cyan-500 dark:border-slate-700"
        />
        <button
          onClick={send}
          disabled={!input.trim()}
          title="Envoyer"
          className="rounded-lg bg-cyan-600 p-2 text-white hover:bg-cyan-500 disabled:opacity-40"
        >
          <SendHorizontal className="h-4 w-4" />
        </button>
      </div>
      <p className="px-3 pb-2 text-[10px] text-slate-500">
        Historique de session — non persisté. Streaming et actions exécution : phase 3.
      </p>
    </aside>
  )
}
