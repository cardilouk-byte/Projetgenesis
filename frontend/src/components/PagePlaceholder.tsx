import { Construction } from 'lucide-react'

export default function PagePlaceholder({ title, phase }: { title: string; phase: number }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="rounded-2xl border border-slate-300 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/60">
        <Construction className="h-8 w-8 text-cyan-500" />
      </div>
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="max-w-md text-sm text-slate-500 dark:text-slate-400">
        Module en construction — fonctionnalité réelle planifiée en phase {phase}. Aucune simulation :
        le module sera câblé au backend avant d'être marqué terminé.
      </p>
    </div>
  )
}
