'use client'

import { Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import useSWR from 'swr'
import { AppHeader } from '@/components/app-header'
import { EditFalloModal } from '@/components/edit-fallo-modal'
import { FallosTable } from '@/components/fallos-table'
import { FolderSidebar } from '@/components/folder-sidebar'
import { LoginScreen } from '@/components/login-screen'
import { PdfViewerModal } from '@/components/pdf-viewer-modal'
import { type UploadData, UploadModal } from '@/components/upload-modal'
import {
  ALL_FOLDER_PATHS,
  type Fallo,
  type FolderPath,
  deleteFallo,
  fetchFallos,
  getLegacyFile,
  folderLabel,
  legacyFolder,
  loadLegacyFallos,
  updateFallo,
  uploadFallo,
} from '@/lib/fallos'

const fetchSession = (url: string) => fetch(url).then((r) => r.json() as Promise<{ ok: boolean }>)
const LEGACY_MIGRATION_KEY = 'fallos-local-migration-complete'
const LEGACY_NAMESPACE_KEY = 'fallos-local-migration-namespace'
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024

export function FallosApp() {
  const { data: session, isLoading, mutate: mutateSession } = useSWR('/api/session', fetchSession)
  const {
    data: fallos = [],
    error: fallosError,
    mutate: refreshFallos,
  } = useSWR(session?.ok ? '/api/fallos' : null, fetchFallos, {
    refreshInterval: 5_000,
  })
  const {
    data: legacyFallos = [],
    error: legacyError,
  } = useSWR(session?.ok ? 'local:legacy-fallos' : null, loadLegacyFallos, {
    revalidateOnFocus: false,
  })

  const [currentFolder, setCurrentFolder] = useState<FolderPath>('Extradición')
  const [search, setSearch] = useState('')
  const [uploadOpen, setUploadOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [viewing, setViewing] = useState<Fallo | null>(null)
  const [editing, setEditing] = useState<Fallo | null>(null)
  const [updating, setUpdating] = useState(false)
  const [migrationDone, setMigrationDone] = useState(false)
  const [migrating, setMigrating] = useState(false)
  const [actionError, setActionError] = useState('')
  const [actionNotice, setActionNotice] = useState('')

  useEffect(() => {
    setMigrationDone(localStorage.getItem(LEGACY_MIGRATION_KEY) === 'complete')
  }, [])

  const counts = useMemo(() => {
    const result: Record<string, number> = {}
    for (const path of ALL_FOLDER_PATHS) result[path] = fallos.filter((f) => f.folder === path).length
    return result
  }, [fallos])

  const visible = useMemo(() => {
    const q = search.toLowerCase()
    return fallos.filter(
      (f) => f.folder === currentFolder && (f.title.toLowerCase().includes(q) || f.court.toLowerCase().includes(q)),
    )
  }, [fallos, currentFolder, search])

  async function handleUpload(data: UploadData) {
    setUploading(true)
    try {
      setActionError('')
      setActionNotice('')
      const result = await uploadFallo({ ...data })
      await refreshFallos((current) => [...(current ?? []), result.fallo], { revalidate: false })
      setUploadOpen(false)
      setCurrentFolder(data.folder)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'No se pudo cargar el fallo.')
    } finally {
      setUploading(false)
    }
  }

  async function handleDelete(fallo: Fallo) {
    if (!confirm('¿Desea eliminar este fallo?')) return
    setActionError('')
    setActionNotice('')
    try {
      const result = await deleteFallo(fallo.id)
      await refreshFallos((current) => current?.filter((item) => item.id !== fallo.id), { revalidate: false })
      if (result.cleanupWarning) {
        setActionNotice('El fallo se eliminó, pero el archivo quedó pendiente de limpieza en el almacenamiento.')
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'No se pudo eliminar el fallo.')
    }
  }

  async function handleUpdate(data: Pick<Fallo, 'folder' | 'title' | 'court' | 'date' | 'summary'>) {
    if (!editing) return
    setUpdating(true)
    setActionError('')
    setActionNotice('')
    try {
      const updated = await updateFallo(editing.id, data)
      await refreshFallos((current) => current?.map((item) => item.id === updated.id ? updated : item), {
        revalidate: false,
      })
      setEditing(null)
      setActionNotice('Cambios guardados. Se reflejarán automáticamente en las pantallas de tus compañeros.')
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'No se pudo actualizar el fallo.')
    } finally {
      setUpdating(false)
    }
  }

  async function migrateLegacyFallos() {
    setMigrating(true)
    setActionError('')
    setActionNotice('')
    const failures: string[] = []
    let imported = 0
    try {
      let namespace = localStorage.getItem(LEGACY_NAMESPACE_KEY)
      if (!namespace) {
        namespace = crypto.randomUUID()
        localStorage.setItem(LEGACY_NAMESPACE_KEY, namespace)
      }
      for (const legacy of legacyFallos) {
        const folder = legacyFolder(legacy.folder)
        if (!folder) {
          failures.push(`${legacy.title}: la carpeta local «${legacy.folder}» no tiene equivalente configurado.`)
          continue
        }
        try {
          const blob = await getLegacyFile(legacy.id)
          if (!blob) throw new Error('No se encontró el archivo adjunto en este navegador.')
          if (blob.size > MAX_UPLOAD_BYTES) throw new Error('El archivo supera el límite de 4 MB.')
          const file = new File([blob], legacy.fileName, { type: legacy.fileType || blob.type })
          await uploadFallo({
            folder,
            title: legacy.title,
            court: legacy.court,
            date: legacy.date,
            summary: legacy.summary || '',
            file,
            legacyId: `${namespace}:${legacy.id}`,
          })
          imported += 1
        } catch (error) {
          failures.push(`${legacy.title}: ${error instanceof Error ? error.message : 'error desconocido'}`)
        }
      }
      await refreshFallos()
      if (failures.length) {
        setActionError(`Se sincronizaron ${imported} de ${legacyFallos.length}. ${failures.join(' ')}`)
      } else {
        localStorage.setItem(LEGACY_MIGRATION_KEY, 'complete')
        setMigrationDone(true)
        setActionNotice(
          `Sincronización terminada: ${imported} fallo(s). Los datos y archivos originales siguen guardados en este navegador como respaldo.`,
        )
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'No se pudieron leer los datos locales.')
    } finally {
      setMigrating(false)
    }
  }

  async function handleLogout() {
    try {
      await fetch('/api/logout', { method: 'POST' })
    } catch {}
    mutateSession({ ok: false }, { revalidate: false })
  }

  if (isLoading) return <div className="min-h-screen bg-nav" aria-busy="true" />

  if (!session?.ok) return <LoginScreen onSuccess={() => mutateSession({ ok: true }, { revalidate: false })} />

  return (
    <div className="flex min-h-screen flex-col text-foreground">
      <AppHeader onLogout={handleLogout} />

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 md:flex-row lg:px-8">
        <FolderSidebar
          current={currentFolder}
          counts={counts}
          onSelect={setCurrentFolder}
          onUpload={() => setUploadOpen(true)}
        />

        <main className="flex min-w-0 flex-1 flex-col gap-4">
          {(fallosError || legacyError || actionError || actionNotice || (!migrationDone && legacyFallos.length > 0)) && (
            <div className="flex flex-col gap-3">
              {fallosError && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive-soft p-3 text-sm text-destructive">{fallosError.message}</p>}
              {legacyError && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive-soft p-3 text-sm text-destructive">No se pudieron leer los datos locales para sincronizar: {legacyError.message}</p>}
              {actionError && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive-soft p-3 text-sm text-destructive">{actionError}</p>}
              {actionNotice && <p role="status" className="rounded-lg border border-primary/20 bg-primary-soft p-3 text-sm text-foreground">{actionNotice}</p>}
              {!migrationDone && legacyFallos.length > 0 && (
                <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
                  <p className="font-semibold text-foreground">Hay {legacyFallos.length} fallo(s) guardado(s) en este navegador.</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Sincronizalos con Supabase para que estén disponibles para tus amigos. Los originales se conservan como respaldo.
                  </p>
                  <button
                    type="button"
                    disabled={migrating || Boolean(legacyError)}
                    onClick={migrateLegacyFallos}
                    className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow hover:bg-primary/90 disabled:opacity-60"
                  >
                    {migrating ? 'Sincronizando...' : 'Sincronizar fallos locales'}
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 shadow-sm sm:flex-row">
            <div className="relative w-full sm:w-80">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <label htmlFor="searchInput" className="sr-only">Buscar fallos</label>
              <input
                id="searchInput"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por carátula, tribunal..."
                className="w-full rounded-lg border border-input py-2 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <p className="text-sm font-semibold text-muted-foreground">
              Mostrando: <span className="font-bold text-nav">{folderLabel(currentFolder)}</span>
            </p>
          </div>

          {fallosError ? (
            <div className="rounded-xl border border-border bg-card p-12 text-center text-sm text-muted-foreground">
              No se pudo cargar el archivo compartido. Revisá la configuración de Supabase y volvé a intentar.
            </div>
          ) : (
            <FallosTable fallos={visible} onView={setViewing} onEdit={setEditing} onDelete={handleDelete} />
          )}
        </main>
      </div>

      {uploadOpen && (
        <UploadModal
          defaultFolder={currentFolder}
          error={actionError}
          pending={uploading}
          onClose={() => setUploadOpen(false)}
          onSubmit={handleUpload}
        />
      )}
      {viewing && <PdfViewerModal fallo={viewing} onClose={() => setViewing(null)} />}
      {editing && (
        <EditFalloModal
          fallo={editing}
          error={actionError}
          pending={updating}
          onClose={() => setEditing(null)}
          onSubmit={handleUpdate}
        />
      )}

      <div className="sr-only" aria-live="polite">
        {actionNotice}
      </div>
    </div>
  )
}
