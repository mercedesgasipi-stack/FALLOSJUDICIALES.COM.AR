export const ROOT_FOLDERS = ['Extradición', 'Medidas', 'Autos de mérito'] as const
export const SUBFOLDER_NAME = 'Jurisprudencia'

export type RootFolder = (typeof ROOT_FOLDERS)[number]

/** A folder path is either a root folder or "<root>/Jurisprudencia". */
export type FolderPath = RootFolder | `${RootFolder}/${typeof SUBFOLDER_NAME}`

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
  id: number
  folder: FolderPath
  title: string
  court: string
  date: string
  summary: string
  fileName: string
  fileType?: string
  hasFile?: boolean
}

const METADATA_KEY = 'fallosData'

export function loadFallos(): Fallo[] {
  try {
    const raw = localStorage.getItem(METADATA_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Fallo[]
    return Array.isArray(parsed) ? parsed.filter((f) => ALL_FOLDER_PATHS.includes(f.folder)) : []
  } catch {
    return []
  }
}

export function saveFallos(fallos: Fallo[]) {
  localStorage.setItem(METADATA_KEY, JSON.stringify(fallos))
}

/* Attached files are too large for localStorage, so they live in IndexedDB keyed by fallo id. */
const DB_NAME = 'fallos-archivos'
const STORE = 'files'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await openDb()
  return new Promise<T>((resolve, reject) => {
    const request = run(db.transaction(STORE, mode).objectStore(STORE))
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export function saveFile(id: number, file: Blob) {
  return withStore('readwrite', (store) => store.put(file, id))
}

export function getFile(id: number) {
  return withStore<Blob | undefined>('readonly', (store) => store.get(id))
}

export function deleteFile(id: number) {
  return withStore('readwrite', (store) => store.delete(id))
}

export function isPdf(fallo: Pick<Fallo, 'fileName' | 'fileType'>) {
  return fallo.fileType === 'application/pdf' || fallo.fileName.toLowerCase().endsWith('.pdf')
}
