import { NextResponse } from 'next/server'
import {
  SESSION_COOKIE,
  createSessionToken,
  credentialsConfigured,
  sessionCookieOptions,
  verifyCredentials,
} from '@/lib/auth'

export async function POST(request: Request) {
  if (!credentialsConfigured()) {
    return NextResponse.json({ ok: false, error: 'not_configured' }, { status: 503 })
  }

  const body = await request.json().catch(() => null)
  const username = typeof body?.username === 'string' ? body.username.trim() : ''
  const password = typeof body?.password === 'string' ? body.password : ''

  if (!username || !password || !verifyCredentials(username, password)) {
    return NextResponse.json({ ok: false }, { status: 401 })
  }

  const response = NextResponse.json({ ok: true })
  response.cookies.set(SESSION_COOKIE, createSessionToken(username), sessionCookieOptions)
  return response
}
