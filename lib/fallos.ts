export const ROOT_FOLDERS = ['Extradición', 'Medidas', 'Autos de mérito'] as const
export const SUBFOLDER_NAME = 'Jurisprudencia'

export type RootFolder = (typeof ROOT_FOLDERS)[number]

/** A folder path is either a root folder or "<root>/Jurisprudencia". */
export type FolderPath = RootFolder | `${RootFolder}/${typeof SUBFOLDER_NAME}`

export function isFolderPath(value: string): value is FolderPath {
  return ALL_FOLDER_PATHS.includes(value as FolderPath)
}

export const ALL_FOLDER_PATHS: FolderPath[] = ROOT_FOLDERS.flatMap((root) => [
  root,
  `${root}/${SUBFOLDER_NAME}` as FolderPath,
])

export function subfolderOf(root: RootFolder): FolderPath {
  return `${root}/${SUBFOLDER_NAME}`
}

export function rootOf(path: FolderPath): RootFolder {
  return path.split('/')[0] as RootFolder
}

export function isSubfolder(path: FolderPath) {
  return path.includes('/')
}

export function folderLabel(path: FolderPath) {
  return path.replace('/', ' › ')
}

export type Fallo = {
  id: string
  folder: FolderPath
  title: string
  court: string
  date: string
  summary: string
  fileName: string
  fileType?: string
  hasFile?: boolean
}

export type LegacyFallo = Omit<Fallo, 'id' | 'folder'> & { id: number; folder: string }

const LEGACY_METADATA_KEY = 'fallosData'
const LEGACY_DB_NAME = 'fallos-archivos'
const LEGACY_STORE = 'files'

export function loadLegacyFallos(): LegacyFallo[] {
  const raw = localStorage.getItem(LEGACY_METADATA_KEY)
  if (!raw) return []
  const parsed: unknown = JSON.parse(raw)
  if (!Array.isArray(parsed)) throw new Error('Los datos locales de fallos no tienen un formato válido.')
  return parsed.filter(
    (item): item is LegacyFallo =>
      typeof item === 'object' &&
      item !== null &&
      Number.isSafeInteger(item.id) &&
      typeof item.folder === 'string' &&
      typeof item.title === 'string' &&
      typeof item.court === 'string' &&
      typeof item.date === 'string' &&
      typeof item.fileName === 'string',
  )
}

export function legacyFolder(folder: string): FolderPath | null {
  const aliases: Record<string, FolderPath> = {
    EXTRADICION: 'Extradición',
    'EXTRADICION/Jurisprudencia': 'Extradición/Jurisprudencia',
    'AUTOS DE MERITO': 'Autos de mérito',
    'AUTOS DE MERITO/Jurisprudencia': 'Autos de mérito/Jurisprudencia',
  }
  if (Object.hasOwn(aliases, folder)) return aliases[folder]
  return isFolderPath(folder) ? folder : null
}

export async function getLegacyFile(id: number): Promise<Blob | undefined> {
  const db = await openLegacyDb()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(LEGACY_STORE, 'readonly')
    const request = transaction.objectStore(LEGACY_STORE).get(id)
    request.onsuccess = () => resolve(request.result as Blob | undefined)
    request.onerror = () => reject(request.error ?? new Error('No se pudo leer el archivo local.'))
    transaction.oncomplete = () => db.close()
    transaction.onerror = () => db.close()
  })
}

function openLegacyDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(LEGACY_DB_NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(LEGACY_STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('No se pudo abrir el archivo local de documentos.'))
  })
}

export async function fetchFallos(): Promise<Fallo[]> {
  const response = await fetch('/api/fallos')
  if (!response.ok) throw new Error(await readApiError(response))
  return response.json() as Promise<Fallo[]>
}

export async function uploadFallo(data: {
  folder: FolderPath
  title: string
  court: string
  date: string
  summary: string
  file: File
  legacyId?: string
}): Promise<{ fallo: Fallo; duplicate: boolean }> {
  const body = new FormData()
  body.set('folder', data.folder)
  body.set('title', data.title)
  body.set('court', data.court)
  body.set('date', data.date)
  body.set('summary', data.summary)
  body.set('file', data.file)
  if (data.legacyId) body.set('legacyId', data.legacyId)
  const response = await fetch('/api/fallos', { method: 'POST', body })
  if (!response.ok) throw new Error(await readApiError(response))
  return response.json() as Promise<{ fallo: Fallo; duplicate: boolean }>
}

export async function updateFallo(
  id: string,
  data: Pick<Fallo, 'folder' | 'title' | 'court' | 'date' | 'summary'>,
): Promise<Fallo> {
  const response = await fetch(`/api/fallos/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!response.ok) throw new Error(await readApiError(response))
  return response.json() as Promise<Fallo>
}

export async function deleteFallo(id: string): Promise<{ cleanupWarning?: boolean }> {
  const response = await fetch(`/api/fallos/${encodeURIComponent(id)}`, { method: 'DELETE' })
  if (!response.ok) throw new Error(await readApiError(response))
  return response.json() as Promise<{ cleanupWarning?: boolean }>
}

export async function fetchFalloFile(id: string): Promise<Blob> {
  const response = await fetch(`/api/fallos/${encodeURIComponent(id)}/file`)
  if (!response.ok) throw new Error(await readApiError(response))
  return response.blob()
}

async function readApiError(response: Response) {
  const body: unknown = await response.json().catch(() => null)
  if (typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string') {
    return body.error
  }
  return `La operación falló (HTTP ${response.status}).`
}

export function isPdf(fallo: Pick<Fallo, 'fileName' | 'fileType'>) {
  return fallo.fileType === 'application/pdf' || fallo.fileName.toLowerCase().endsWith('.pdf')
}
