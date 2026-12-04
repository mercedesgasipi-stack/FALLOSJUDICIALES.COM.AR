import { NextResponse } from 'next/server'
import { isFolderPath } from '@/lib/fallos'
import { hasAuthenticatedSession } from '@/lib/route-auth'
import {
  createFallo,
  listFallos,
  SupabaseConfigurationError,
  SupabaseError,
} from '@/lib/supabase'

export const runtime = 'nodejs'

export async function GET() {
  if (!(await hasAuthenticatedSession())) {
    return NextResponse.json({ error: 'Iniciá sesión para ver los fallos.' }, { status: 401 })
  }
  try {
    return NextResponse.json(await listFallos(), {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (error) {
    return failure(error)
  }
}

export async function POST(request: Request) {
  if (!(await hasAuthenticatedSession())) {
    return NextResponse.json({ error: 'Iniciá sesión para cargar un fallo.' }, { status: 401 })
  }
  try {
    const form = await request.formData()
    const file = form.get('file')
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Adjuntá un archivo PDF o Word.' }, { status: 400 })
    }
    const folder = String(form.get('folder') ?? '')
    if (!isFolderPath(folder)) {
      return NextResponse.json({ error: 'La carpeta seleccionada no es válida.' }, { status: 400 })
    }
    const result = await createFallo({
      folder,
      title: String(form.get('title') ?? '').trim(),
      court: String(form.get('court') ?? '').trim(),
      date: String(form.get('date') ?? ''),
      summary: String(form.get('summary') ?? '').trim(),
      file,
      legacyId: typeof form.get('legacyId') === 'string' ? String(form.get('legacyId')) : undefined,
    })
    return NextResponse.json(result, { status: result.duplicate ? 200 : 201 })
  } catch (error) {
    return failure(error)
  }
}

function failure(error: unknown) {
  if (error instanceof SupabaseConfigurationError) {
    return NextResponse.json({ error: error.message }, { status: 503 })
  }
  if (error instanceof SupabaseError) {
    const status = /carpeta|completá|fecha|supera el límite|solo se permiten|archivo PDF|no se encontró/i.test(error.message)
      ? 400
      : 502
    return NextResponse.json({ error: error.message }, { status })
  }
  console.error('Fallos API request failed:', error)
  return NextResponse.json({ error: 'Ocurrió un error inesperado al guardar el fallo.' }, { status: 500 })
}
