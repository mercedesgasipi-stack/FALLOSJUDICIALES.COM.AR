import { NextResponse } from 'next/server'
import { isFolderPath } from '@/lib/fallos'
import { hasAuthenticatedSession } from '@/lib/route-auth'
import { deleteFallo, SupabaseConfigurationError, SupabaseError, updateFallo } from '@/lib/supabase'

export const runtime = 'nodejs'

type RouteContext = { params: Promise<{ id: string }> }

export async function DELETE(_request: Request, { params }: RouteContext) {
  if (!(await hasAuthenticatedSession())) {
    return NextResponse.json({ error: 'Iniciá sesión para eliminar un fallo.' }, { status: 401 })
  }
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: 'El identificador del fallo no es válido.' }, { status: 400 })
  }
  try {
    return NextResponse.json(await deleteFallo(id))
  } catch (error) {
    if (error instanceof SupabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    if (error instanceof SupabaseError) {
      return NextResponse.json({ error: error.message }, { status: 502 })
    }
    console.error('Fallos delete failed:', error)
    return NextResponse.json({ error: 'No se pudo eliminar el fallo.' }, { status: 500 })
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  if (!(await hasAuthenticatedSession())) {
    return NextResponse.json({ error: 'Iniciá sesión para editar un fallo.' }, { status: 401 })
  }
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: 'El identificador del fallo no es válido.' }, { status: 400 })
  }
  try {
    const body: unknown = await request.json().catch(() => null)
    if (typeof body !== 'object' || body === null) {
      return NextResponse.json({ error: 'Los datos del fallo no son válidos.' }, { status: 400 })
    }
    const folder =
      'folder' in body && typeof body.folder === 'string' && isFolderPath(body.folder)
        ? body.folder
        : null
    if (!folder) {
      return NextResponse.json({ error: 'La carpeta seleccionada no es válida.' }, { status: 400 })
    }
    const result = await updateFallo(id, {
      folder,
      title: 'title' in body && typeof body.title === 'string' ? body.title : '',
      court: 'court' in body && typeof body.court === 'string' ? body.court : '',
      date: 'date' in body && typeof body.date === 'string' ? body.date : '',
      summary: 'summary' in body && typeof body.summary === 'string' ? body.summary : '',
    })
    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof SupabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    if (error instanceof SupabaseError) {
      const status = /no se encontró/i.test(error.message)
        ? 404
        : /carpeta|completá|fecha/i.test(error.message)
          ? 400
          : 502
      return NextResponse.json({ error: error.message }, { status })
    }
    console.error('Fallos update failed:', error)
    return NextResponse.json({ error: 'No se pudo actualizar el fallo.' }, { status: 500 })
  }
}
