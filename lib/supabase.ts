import 'server-only'
import { createHash, randomUUID } from 'node:crypto'
import { ALL_FOLDER_PATHS, type Fallo, type FolderPath } from '@/lib/fallos'

export const MAX_FILE_BYTES = 4 * 1024 * 1024
const BUCKET = 'fallos-judiciales'

type FalloRow = {
  id: string
  folder: FolderPath
  title: string
  court: string
  date: string
  summary: string
  file_name: string
  file_type: string
  file_path: string
  legacy_id: string | null
  updated_at: string
}

export class SupabaseError extends Error {}
export class SupabaseConfigurationError extends SupabaseError {}

function config() {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, '')
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new SupabaseConfigurationError('Falta configurar el almacenamiento compartido en el servidor.')
  let parsedUrl: URL
  try {
    parsedUrl = new URL(url)
  } catch {
    throw new SupabaseConfigurationError('La URL de Supabase configurada en el servidor no es válida.')
  }
  const localDevelopmentUrl =
    process.env.NODE_ENV !== 'production' &&
    parsedUrl.protocol === 'http:' &&
    ['localhost', '127.0.0.1'].includes(parsedUrl.hostname)
  if (parsedUrl.protocol !== 'https:' && !localDevelopmentUrl) {
    throw new SupabaseConfigurationError('La URL de Supabase debe usar HTTPS.')
  }
  return { url, key }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { url, key } = config()
  const response = await fetch(`${url}${path}`, {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      ...init.headers,
    },
    cache: 'no-store',
  })
  if (!response.ok) {
    const body = await response.text()
    console.error('Supabase request failed:', response.status, body.slice(0, 500))
    throw new SupabaseError('No se pudo completar la operación en el almacenamiento compartido.')
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

function toFallo(row: FalloRow): Fallo {
  return {
    id: row.id,
    folder: row.folder,
    title: row.title,
    court: row.court,
    date: row.date,
    summary: row.summary,
    fileName: row.file_name,
    fileType: row.file_type,
    hasFile: true,
  }
}

function rowSelect() {
  return 'id,folder,title,court,date,summary,file_name,file_type,file_path,legacy_id,updated_at'
}

function filePath(id: string, fileName: string) {
  return `${id}/${fileName}`
}

function encodedStoragePath(path: string) {
  return path.split('/').map(encodeURIComponent).join('/')
}

export async function listFallos(): Promise<Fallo[]> {
  const rows = await request<FalloRow[]>(
    `/rest/v1/fallos?select=${rowSelect()}&order=date.desc,title.asc`,
  )
  return rows.map(toFallo)
}

export async function findLegacyFallo(legacyId: string): Promise<Fallo | null> {
  const params = new URLSearchParams({
    select: rowSelect(),
    legacy_id: `eq.${legacyId}`,
    limit: '1',
  })
  const rows = await request<FalloRow[]>(`/rest/v1/fallos?${params}`)
  return rows[0] ? toFallo(rows[0]) : null
}

export async function createFallo(input: {
  folder: FolderPath
  title: string
  court: string
  date: string
  summary: string
  file: File
  legacyId?: string
}): Promise<{ fallo: Fallo; duplicate: boolean }> {
  if (!ALL_FOLDER_PATHS.includes(input.folder)) throw new SupabaseError('La carpeta seleccionada no es válida.')
  if (!input.title || !input.court || !input.date || !input.file.size) {
    throw new SupabaseError('Completá los datos del fallo y adjuntá un archivo.')
  }
  const parsedDate = new Date(`${input.date}T00:00:00.000Z`)
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(input.date) ||
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== input.date
  ) {
    throw new SupabaseError('La fecha ingresada no es válida.')
  }
  if (input.file.size > MAX_FILE_BYTES) {
    throw new SupabaseError('El archivo supera el límite de 4 MB. Reducilo antes de volver a cargarlo.')
  }
  if (!/\.(pdf|doc|docx)$/i.test(input.file.name)) {
    throw new SupabaseError('Solo se permiten archivos PDF o Word (DOC/DOCX).')
  }
  if (input.legacyId && input.legacyId.length > 200) {
    throw new SupabaseError('El identificador del archivo local no es válido.')
  }
  if (input.legacyId) {
    const existing = await findLegacyFallo(input.legacyId)
    if (existing) return { fallo: existing, duplicate: true }
  }

  const id = input.legacyId
    ? deterministicId(input.legacyId)
    : randomUUID()
  const fileName = input.file.name.split(/[\\/]/).pop()?.replace(/[^\p{L}\p{N}._ -]/gu, '_').slice(0, 180) || 'fallo'
  const fileType = mimeType(input.file)
  const objectPath = filePath(id, fileName)
  await uploadObject(objectPath, input.file, fileType)

  try {
    const insertParams = new URLSearchParams({ select: rowSelect() })
    if (input.legacyId) insertParams.set('on_conflict', 'legacy_id')
    const inserted = await request<FalloRow[]>(`/rest/v1/fallos?${insertParams}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Prefer: input.legacyId
          ? 'resolution=ignore-duplicates,return=representation'
          : 'return=representation',
      },
      body: JSON.stringify({
        id,
        folder: input.folder,
        title: input.title,
        court: input.court,
        date: input.date,
        summary: input.summary,
        file_name: fileName,
        file_type: fileType,
        file_path: objectPath,
        legacy_id: input.legacyId ?? null,
      }),
    })
    if (!inserted[0] && input.legacyId) {
      const existing = await findLegacyFallo(input.legacyId)
      if (existing) return { fallo: existing, duplicate: true }
    }
    if (!inserted[0]) throw new SupabaseError('Supabase no confirmó el guardado del fallo.')
    return { fallo: toFallo(inserted[0]), duplicate: false }
  } catch (error) {
    if (!input.legacyId) {
      await removeObject(objectPath).catch((cleanupError) => {
        console.error('Could not roll back uploaded fallo object:', cleanupError)
      })
    }
    if (error instanceof SupabaseError) throw error
    throw new SupabaseError('No se pudo guardar el fallo en Supabase.')
  }
}

export async function updateFallo(
  id: string,
  input: { folder: FolderPath; title: string; court: string; date: string; summary: string },
): Promise<Fallo> {
  if (!ALL_FOLDER_PATHS.includes(input.folder)) throw new SupabaseError('La carpeta seleccionada no es válida.')
  if (!input.title.trim() || !input.court.trim() || !input.date) {
    throw new SupabaseError('Completá la carátula, el tribunal y la fecha.')
  }
  const parsedDate = new Date(`${input.date}T00:00:00.000Z`)
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(input.date) ||
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== input.date
  ) {
    throw new SupabaseError('La fecha ingresada no es válida.')
  }
  const params = new URLSearchParams({ select: rowSelect(), id: `eq.${id}` })
  const rows = await request<FalloRow[]>(`/rest/v1/fallos?${params}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify({
      folder: input.folder,
      title: input.title.trim(),
      court: input.court.trim(),
      date: input.date,
      summary: input.summary.trim(),
      updated_at: new Date().toISOString(),
    }),
  })
  if (!rows[0]) throw new SupabaseError('No se encontró el fallo que querés editar.')
  return toFallo(rows[0])
}

function mimeType(file: File) {
  const byExtension: Record<string, string> = {
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  }
  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
  const expected = byExtension[extension]
  if (!expected) throw new SupabaseError('Solo se permiten archivos PDF o Word (DOC/DOCX).')
  return expected
}

function deterministicId(value: string) {
  const hex = createHash('sha256').update(`fallos-local:${value}`).digest('hex').slice(0, 32)
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20)}`
}

async function uploadObject(path: string, file: File, contentType: string) {
  const { url, key } = config()
  const response = await fetch(`${url}/storage/v1/object/${BUCKET}/${encodedStoragePath(path)}`, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': contentType,
      'x-upsert': 'true',
    },
    body: file,
    cache: 'no-store',
  })
  if (!response.ok) {
    const body = await response.text()
    console.error('Supabase storage upload failed:', response.status, body.slice(0, 500))
    throw new SupabaseError('No se pudo guardar el archivo. Verificá la configuración del bucket privado.')
  }
}

async function removeObject(path: string) {
  const { url, key } = config()
  const response = await fetch(`${url}/storage/v1/object/${BUCKET}`, {
    method: 'DELETE',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ prefixes: [path] }),
    cache: 'no-store',
  })
  if (!response.ok) {
    const body = await response.text()
    console.error('Supabase storage delete failed:', response.status, body.slice(0, 500))
    throw new SupabaseError('No se pudo eliminar el archivo del bucket.')
  }
}

async function getFalloRow(id: string): Promise<FalloRow | null> {
  const params = new URLSearchParams({ select: rowSelect(), id: `eq.${id}`, limit: '1' })
  const rows = await request<FalloRow[]>(`/rest/v1/fallos?${params}`)
  return rows[0] ?? null
}

export async function getFalloFile(id: string) {
  const row = await getFalloRow(id)
  if (!row) throw new SupabaseError('No se encontró el fallo solicitado.')
  const { url, key } = config()
  const response = await fetch(
    `${url}/storage/v1/object/${BUCKET}/${encodedStoragePath(row.file_path)}`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` }, cache: 'no-store' },
  )
  if (!response.ok) {
    const body = await response.text()
    console.error('Supabase storage download failed:', response.status, body.slice(0, 500))
    throw new SupabaseError('No se pudo leer el archivo guardado.')
  }
  return { row, body: response.body }
}

export async function deleteFallo(id: string) {
  const row = await getFalloRow(id)
  if (!row) throw new SupabaseError('No se encontró el fallo solicitado.')
  const params = new URLSearchParams({ id: `eq.${id}` })
  await request<undefined>(`/rest/v1/fallos?${params}`, { method: 'DELETE' })
  try {
    await removeObject(row.file_path)
    return { cleanupWarning: false }
  } catch {
    return { cleanupWarning: true }
  }
}
