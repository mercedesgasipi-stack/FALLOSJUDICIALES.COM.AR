'use client'

import { Search } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import useSWR from 'swr'
import { AppHeader } from '@/components/app-header'
import { FallosTable } from '@/components/fallos-table'
import { FolderSidebar } from '@/components/folder-sidebar'
import { LoginScreen } from '@/components/login-screen'
import { PdfViewerModal } from '@/components/pdf-viewer-modal'
import { type UploadData, UploadModal } from '@/components/upload-modal'
import {
  ALL_FOLDER_PATHS,
  type Fallo,
  type FolderPath,
  deleteFile,
  folderLabel,
  loadFallos,
  saveFallos,
  saveFile,
} from '@/lib/fallos'

const fetchSession = (url: string) => fetch(url).then((r) => r.json() as Promise<{ ok: boolean }>)

export function FallosApp() {
  const { data: session, isLoading, mutate: mutateSession } = useSWR('/api/session', fetchSession)
  const { data: fallos = [], mutate: setFallos } = useSWR(session?.ok ? 'local:fallos' : null, loadFallos, {
    revalidateOnFocus: false,
  })

  const [currentFolder, setCurrentFolder] = useState<FolderPath>('Extradición')
  const [search, setSearch] = useState('')
  const [uploadOpen, setUploadOpen] = useState(false)
  const [viewing, setViewing] = useState<Fallo | null>(null)

  const persist = useCallback(
    (next: Fallo[]) => {
      saveFallos(next)
      setFallos(next, { revalidate: false })
    },
    [setFallos],
  )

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
    const id = Date.now()
    try {
      await saveFile(id, data.file)
    } catch {
      alert('No se pudo guardar el archivo en este navegador.')
      return
    }
    persist([
      ...fallos,
      {
        id,
        folder: data.folder,
        title: data.title,
        court: data.court,
        date: data.date,
        summary: data.summary,
        fileName: data.file.name,
        fileType: data.file.type,
        hasFile: true,
      },
    ])
    setUploadOpen(false)
    setCurrentFolder(data.folder)
  }

  function handleDelete(fallo: Fallo) {
    if (!confirm('¿Desea eliminar este fallo?')) return
    persist(fallos.filter((f) => f.id !== fallo.id))
    deleteFile(fallo.id).catch(() => {})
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

          <FallosTable fallos={visible} onView={setViewing} onDelete={handleDelete} />
        </main>
      </div>

      {uploadOpen && (
        <UploadModal defaultFolder={currentFolder} onClose={() => setUploadOpen(false)} onSubmit={handleUpload} />
      )}
      {viewing && <PdfViewerModal fallo={viewing} onClose={() => setViewing(null)} />}
    </div>
  )
}
