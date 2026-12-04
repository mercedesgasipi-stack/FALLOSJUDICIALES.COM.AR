import { cookies } from 'next/headers'
import { FallosApp } from '@/components/fallos-app'
import { LoginScreen } from '@/components/login-screen'
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth'

export default async function Page() {
  const cookieStore = await cookies()
  const authenticated = verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value)

  return authenticated ? <FallosApp /> : <LoginScreen />
}
