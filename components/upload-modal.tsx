'use client'

import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ALL_FOLDER_PATHS, type FolderPath, folderLabel } from '@/lib/fallos'

export type UploadData = {
  folder: FolderPath
  title: string
  court: string
  date: string
  summary: string
  file: File
}

type Props = {
  defaultFolder: FolderPath
  error?: string
  pending?: boolean
  onClose: () => void
  onSubmit: (data: UploadData) => void
}

const inputClass =
  'w-full rounded-lg border border-input px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring'
const labelClass = 'mb-1 block text-xs font-bold uppercase text-secondary-foreground'

export function UploadModal({ defaultFolder, error, pending = false, onClose, onSubmit }: Props) {
  const [fileError, setFileError] = useState('')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const file = data.get('file')
    if (!(file instanceof File) || file.size === 0) {
      setFileError('Seleccioná un archivo.')
      return
    }
    if (file.size > 4 * 1024 * 1024) {
      setFileError('El archivo supera el límite de 4 MB para esta carga.')
      return
    }
    setFileError('')
    onSubmit({
      folder: data.get('folder') as FolderPath,
      title: String(data.get('title')).trim(),
      court: String(data.get('court')).trim(),
      date: String(data.get('date')),
      summary: String(data.get('summary') ?? '').trim(),
      file,
    })
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-nav/50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-title"
        className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-xl"
      >
        <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
          <h2 id="upload-title" className="text-lg font-bold text-foreground">Cargar Fallo Judicial</h2>
          <button type="button" onClick={onClose} className="text-muted-foreground hover:text-foreground" aria-label="Cerrar">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && <p role="alert" className="rounded bg-destructive-soft p-2 text-center text-xs font-semibold text-destructive">{error}</p>}
          <div>
            <label htmlFor="formFolder" className={labelClass}>Carpeta de Destino</label>
            <select id="formFolder" name="folder" defaultValue={defaultFolder} className={`${inputClass} bg-card`}>
              {ALL_FOLDER_PATHS.map((p) => (
                <option key={p} value={p}>{folderLabel(p)}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="formTitle" className={labelClass}>Carátula / Expediente</label>
            <input id="formTitle" name="title" required className={inputClass} placeholder="Ej: Pérez, Juan s/ Extradición" />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="formCourt" className={labelClass}>Tribunal / Juzgado</label>
              <input id="formCourt" name="court" required className={inputClass} placeholder="Ej: Juzgado Federal 1" />
            </div>
            <div>
              <label htmlFor="formDate" className={labelClass}>Fecha del Fallo</label>
              <input id="formDate" name="date" type="date" required className={inputClass} />
            </div>
          </div>

          <div>
            <label htmlFor="formSummary" className={labelClass}>Resumen / Sumario</label>
            <textarea id="formSummary" name="summary" rows={3} className={inputClass} placeholder="Breve descripción o doctrina del fallo..." />
          </div>

          <div>
            <label htmlFor="formFile" className={labelClass}>Archivo Adjunto (PDF/DOCX)</label>
            <input
              id="formFile"
              name="file"
              type="file"
              required
              accept=".pdf,.doc,.docx,application/pdf"
              className="w-full text-sm text-muted-foreground file:mr-4 file:rounded-lg file:border-0 file:bg-primary-soft file:px-4 file:py-2 file:text-sm file:font-semibold file:text-primary hover:file:bg-primary-soft/70"
            />
            <p className="mt-1 text-xs text-muted-foreground">Tamaño máximo: 4 MB.</p>
            {fileError && <p role="alert" className="mt-1 text-xs font-semibold text-destructive">{fileError}</p>}
          </div>

          <div className="flex justify-end gap-3 border-t border-border pt-3">
            <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-semibold text-secondary-foreground hover:bg-accent">
              Cancelar
            </button>
            <button type="submit" disabled={pending} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow hover:bg-primary/90 disabled:opacity-60">
              {pending ? 'Guardando...' : 'Guardar Fallo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
