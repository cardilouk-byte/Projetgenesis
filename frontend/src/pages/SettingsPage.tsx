import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, RefreshCw, Save } from 'lucide-react'
import { api, type AIConfig, type AIProvidersStatus } from '../services/api'

export default function SettingsPage() {
  const [config, setConfig] = useState<AIConfig | null>(null)
  const [status, setStatus] = useState<AIProvidersStatus | null>(null)
  const [provider, setProvider] = useState('ollama')
  const [baseUrl, setBaseUrl] = useState('')
  const [model, setModel] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [testing, setTesting] = useState(false)
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    api
      .getAIConfig()
      .then((c) => {
        setConfig(c)
        setProvider(c.provider)
        setBaseUrl(c.base_url)
        setModel(c.model)
      })
      .catch((e: unknown) => setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Erreur' }))
    api.aiProviders().then(setStatus).catch(() => setStatus(null))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const save = async () => {
    setSaving(true)
    setMessage(null)
    try {
      const updated = await api.updateAIConfig({
        provider,
        base_url: baseUrl,
        model,
        ...(apiKey ? { api_key: apiKey } : {}),
      })
      setConfig(updated)
      setApiKey('')
      setMessage({ type: 'success', text: 'Configuration enregistrée.' })
      load()
    } catch (e) {
      setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Erreur inconnue' })
    } finally {
      setSaving(false)
    }
  }

  const test = async () => {
    setTesting(true)
    setMessage(null)
    try {
      const res = await api.testAIConnection()
      setMessage({
        type: 'success',
        text: `Connexion réussie. Modèles disponibles : ${res.models.join(', ') || 'aucun'}`,
      })
    } catch (e) {
      setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Erreur inconnue' })
    } finally {
      setTesting(false)
    }
  }

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-cyan-500 dark:border-slate-700'

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-sm text-slate-500">Configuration du moteur IA de PROJECT GENESIS.</p>
      </div>

      {message && (
        <div
          className={`flex items-center gap-2 rounded-lg p-3 text-sm ${
            message.type === 'success'
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
              : 'bg-red-500/10 text-red-500'
          }`}
        >
          {message.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertTriangle className="h-4 w-4 shrink-0" />}
          {message.text}
        </div>
      )}

      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/60">
        <h2 className="font-semibold">AI Models</h2>
        <div>
          <label htmlFor="provider" className="mb-1 block text-sm font-medium">Provider</label>
          <select id="provider" value={provider} onChange={(e) => setProvider(e.target.value)} className={inputClass}>
            <option value="ollama">Ollama (local)</option>
            <option value="openai_compatible">API compatible OpenAI</option>
          </select>
        </div>
        <div>
          <label htmlFor="baseUrl" className="mb-1 block text-sm font-medium">URL du provider</label>
          <input
            id="baseUrl"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder="http://127.0.0.1:11434"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="model" className="mb-1 block text-sm font-medium">Modèle</label>
          <input
            id="model"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder="Auto : premier modèle disponible"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="apiKey" className="mb-1 block text-sm font-medium">Clé API (si requise)</label>
          <input
            id="apiKey"
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder={config?.has_api_key ? 'Clé enregistrée — laissez vide pour conserver' : 'Optionnel'}
            className={inputClass}
          />
          <p className="mt-1 text-xs text-slate-500">
            La clé est stockée en base locale, jamais renvoyée par l'API ni écrite dans les logs.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => void save()}
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-40"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
          <button
            onClick={() => void test()}
            disabled={testing}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm dark:border-slate-700 disabled:opacity-40"
          >
            {testing ? 'Test…' : 'Tester la connexion'}
          </button>
        </div>
        <p className="text-xs text-slate-500">
          Le test utilise la configuration enregistrée : enregistrez d'abord vos modifications.
        </p>
      </section>

      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Détection Ollama local</h2>
          <button onClick={load} title="Actualiser" className="rounded-lg p-2 text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-800">
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
        {status ? (
          <>
            <p className="font-mono text-xs text-slate-500">{status.ollama_local.url}</p>
            <p className="text-sm">
              {status.ollama_local.detected ? (
                <span className="text-emerald-500">Ollama détecté</span>
              ) : (
                <span className="text-amber-500">Ollama non détecté — démarrez Ollama sur cette machine.</span>
              )}
            </p>
            {status.ollama_local.models.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {status.ollama_local.models.map((m) => (
                  <span key={m} className="rounded-full bg-slate-200 px-2 py-0.5 font-mono text-[10px] dark:bg-slate-800">
                    {m}
                  </span>
                ))}
              </div>
            )}
            <p className="text-xs text-slate-500">
              Provider actif : {status.active.provider} —{' '}
              {status.active.reachable ? 'joignable' : 'injoignable'}
            </p>
          </>
        ) : (
          <p className="text-sm text-slate-500">Détection en cours…</p>
        )}
      </section>

      <p className="text-xs text-slate-500">
        Autres sections (Général, Éditeur, Sécurité, Stockage) : phases suivantes.
      </p>
    </div>
  )
}
