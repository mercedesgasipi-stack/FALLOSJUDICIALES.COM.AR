import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'

export const SESSION_COOKIE = 'fallos_session'
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8

function getSecret() {
  return process.env.SESSION_SECRET || process.env.APP_PASSWORD || ''
}

function sign(value: string) {
  return createHmac('sha256', getSecret()).update(value).digest('base64url')
}

function safeEqual(a: string, b: string) {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB)
}

export function credentialsConfigured() {
  return Boolean(process.env.APP_USER && process.env.APP_PASSWORD)
}

export function verifyCredentials(username: string, password: string) {
  if (!credentialsConfigured()) return false
  const userOk = safeEqual(username, process.env.APP_USER as string)
  const passOk = safeEqual(password, process.env.APP_PASSWORD as string)
  return userOk && passOk
}

export function createSessionToken(username: string) {
  const expires = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS
  const payload = `${Buffer.from(username).toString('base64url')}.${expires}`
  return `${payload}.${sign(payload)}`
}

export function verifySessionToken(token: string | undefined) {
  if (!token || !getSecret()) return false
  const parts = token.split('.')
  if (parts.length !== 3) return false
  const [user, expires, signature] = parts
  if (!safeEqual(signature, sign(`${user}.${expires}`))) return false
  return Number(expires) > Math.floor(Date.now() / 1000)
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: SESSION_MAX_AGE_SECONDS,
}
