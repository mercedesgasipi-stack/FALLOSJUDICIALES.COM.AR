'use client'

import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ALL_FOLDER_PATHS, type Fallo, folderLabel, isFolderPath } from '@/lib/fallos'

type Props = {
  fallo: Fallo
  error?: string
  pending?: boolean
  onClose: () => void
  onSubmit: (data: Pick<Fallo, 'folder' | 'title' | 'court' | 'date' | 'summary'>) => void
}

const inputClass = 'w-full rounded-lg border border-input px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring'
const labelClass = 'mb-1 block text-xs font-bold uppercase text-secondary-foreground'

export function EditFalloModal({ fallo, error, pending = false, onClose, onSubmit }: Props) {
  const [folder, setFolder] = useState(fallo.folder)
  const [title, setTitle] = useState(fallo.title)
  const [court, setCourt] = useState(fallo.court)
  const [date, setDate] = useState(fallo.date)
  const [summary, setSummary] = useState(fallo.summary)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit({ folder, title: title.trim(), court: court.trim(), date, summary: summary.trim() })
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-nav/50 p-4"
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="edit-title" className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
          <h2 id="edit-title" className="text-lg font-bold text-foreground">Editar fallo judicial</h2>
          <button type="button" onClick={onClose} className="text-muted-foreground hover:text-foreground" aria-label="Cerrar">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-4">
          {error && <p role="alert" className="rounded bg-destructive-soft p-2 text-center text-xs font-semibold text-destructive">{error}</p>}
          <div>
            <label htmlFor="editFolder" className={labelClass}>Carpeta</label>
            <select
              id="editFolder"
              value={folder}
              onChange={(event) => {
                if (isFolderPath(event.target.value)) setFolder(event.target.value)
              }}
              className={`${inputClass} bg-card`}
            >
              {ALL_FOLDER_PATHS.map((path) => <option key={path} value={path}>{folderLabel(path)}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="editTitle" className={labelClass}>Carátula / Expediente</label>
            <input id="editTitle" value={title} onChange={(event) => setTitle(event.target.value)} required className={inputClass} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="editCourt" className={labelClass}>Tribunal / Juzgado</label>
              <input id="editCourt" value={court} onChange={(event) => setCourt(event.target.value)} required className={inputClass} />
            </div>
            <div>
              <label htmlFor="editDate" className={labelClass}>Fecha del Fallo</label>
              <input id="editDate" type="date" value={date} onChange={(event) => setDate(event.target.value)} required className={inputClass} />
            </div>
          </div>
          <div>
            <label htmlFor="editSummary" className={labelClass}>Resumen / Sumario</label>
            <textarea id="editSummary" value={summary} onChange={(event) => setSummary(event.target.value)} rows={3} className={inputClass} />
          </div>
          <div className="flex justify-end gap-3 border-t border-border pt-3">
            <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-semibold text-secondary-foreground hover:bg-accent">Cancelar</button>
            <button type="submit" disabled={pending} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow hover:bg-primary/90 disabled:opacity-60">
              {pending ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
