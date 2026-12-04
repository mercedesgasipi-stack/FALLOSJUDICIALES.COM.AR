'use client'

import { Download, ExternalLink, FileWarning, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { type Fallo, fetchFalloFile, isPdf } from '@/lib/fallos'

type ViewerState =
  | { status: 'loading' }
  | { status: 'missing'; message: string }
  | { status: 'ready'; url: string }

export function PdfViewerModal({ fallo, onClose }: { fallo: Fallo; onClose: () => void }) {
  const [state, setState] = useState<ViewerState>({ status: 'loading' })

  useEffect(() => {
    let url: string | null = null
    let cancelled = false
    fetchFalloFile(fallo.id)
      .then((blob) => {
        if (cancelled) return
        url = URL.createObjectURL(blob)
        setState({ status: 'ready', url })
      })
      .catch((error: unknown) =>
        !cancelled &&
        setState({
          status: 'missing',
          message: error instanceof Error ? error.message : 'No se pudo abrir el archivo.',
        }),
      )
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [fallo.id])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const pdf = isPdf(fallo)

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-nav/70 p-2 sm:p-6"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="viewer-title"
        className="flex h-full max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl"
      >
        <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-3">
          <div className="min-w-0">
            <h2 id="viewer-title" className="truncate text-base font-bold text-foreground">{fallo.title}</h2>
            <p className="truncate text-xs text-muted-foreground">
              {fallo.fileName} · {fallo.court} · <span className="font-mono">{fallo.date}</span>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {state.status === 'ready' && (
              <>
                <a
                  href={state.url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded p-2 text-muted-foreground transition hover:bg-accent hover:text-foreground"
                  aria-label="Abrir en nueva pestaña"
                  title="Abrir en nueva pestaña"
                >
                  <ExternalLink className="size-4" aria-hidden="true" />
                </a>
                <a
                  href={state.url}
                  download={fallo.fileName}
                  className="rounded p-2 text-muted-foreground transition hover:bg-accent hover:text-foreground"
                  aria-label="Descargar archivo"
                  title="Descargar"
                >
                  <Download className="size-4" aria-hidden="true" />
                </a>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded p-2 text-muted-foreground transition hover:bg-accent hover:text-foreground"
              aria-label="Cerrar visor"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center bg-muted">
          {state.status === 'loading' && <p className="text-sm text-muted-foreground">Cargando documento...</p>}

          {state.status === 'missing' && (
            <Message
              title="Archivo no disponible"
              text={state.message}
            />
          )}

          {state.status === 'ready' && pdf && (
            <iframe src={state.url} title={`Documento: ${fallo.fileName}`} className="size-full border-0 bg-card" />
          )}

          {state.status === 'ready' && !pdf && (
            <Message
              title="Vista previa no disponible"
              text="Los archivos Word no se pueden mostrar en el navegador. Usá el botón de descarga para abrirlo."
            />
          )}
        </div>
      </div>
    </div>
  )
}

function Message({ title, text }: { title: string; text: string }) {
  return (
    <div className="flex max-w-sm flex-col items-center gap-2 p-8 text-center">
      <FileWarning className="size-10 text-muted-foreground" aria-hidden="true" />
      <p className="font-semibold text-foreground">{title}</p>
      <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
    </div>
  )
}
