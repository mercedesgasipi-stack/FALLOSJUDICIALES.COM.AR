import { NextResponse } from 'next/server'
import { hasAuthenticatedSession } from '@/lib/route-auth'
import { getFalloFile, SupabaseConfigurationError, SupabaseError } from '@/lib/supabase'

export const runtime = 'nodejs'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await hasAuthenticatedSession())) {
    return NextResponse.json({ error: 'Iniciá sesión para abrir este archivo.' }, { status: 401 })
  }
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: 'El identificador del fallo no es válido.' }, { status: 400 })
  }
  try {
    const { row, body } = await getFalloFile(id)
    if (!body) return NextResponse.json({ error: 'El archivo no está disponible.' }, { status: 502 })
    return new Response(body, {
      headers: {
        'Cache-Control': 'private, no-store',
        'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(row.file_name)}`,
        'Content-Type': row.file_type || 'application/octet-stream',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch (error) {
    if (error instanceof SupabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    if (error instanceof SupabaseError) {
      const status = /no se encontró/i.test(error.message) ? 404 : 502
      return NextResponse.json({ error: error.message }, { status })
    }
    console.error('Fallos file read failed:', error)
    return NextResponse.json({ error: 'No se pudo abrir el archivo.' }, { status: 500 })
  }
}
