'use client'

import { useState } from 'react'
import { Lock, LogIn, Scale, User } from 'lucide-react'

export function LoginScreen({ onSuccess }: { onSuccess?: () => void } = {}) {
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    setPending(true)
    setError(null)
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: data.get('username'), password: data.get('password') }),
      })
      if (res.ok) {
        form.reset()
        if (onSuccess) onSuccess()
        else window.location.reload()
      } else if (res.status === 503) {
        setError('El acceso aún no está configurado en el servidor.')
      } else {
        setError('Usuario o contraseña incorrectos.')
      }
    } catch {
      setError('Usuario o contraseña incorrectos.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-nav/95 p-4">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 shadow-2xl">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex size-16 items-center justify-center rounded-full bg-nav text-ring shadow-lg">
            <Scale className="size-7" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-nav">Portal Jurídico</h1>
          <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Acceso Restringido
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="username" className="mb-1 block text-xs font-bold uppercase text-secondary-foreground">
              Usuario
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                id="username"
                name="username"
                type="text"
                required
                autoComplete="username"
                placeholder="Ingrese su usuario"
                className="w-full rounded-lg border border-input py-2 pl-10 pr-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>
          <div>
            <label htmlFor="password" className="mb-1 block text-xs font-bold uppercase text-secondary-foreground">
              Contraseña
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                id="password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                className="w-full rounded-lg border border-input py-2 pl-10 pr-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded bg-destructive-soft p-2 text-center text-xs font-semibold text-destructive">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-nav py-2.5 font-semibold text-nav-foreground shadow-md transition hover:bg-nav/90 disabled:opacity-60"
          >
            <LogIn className="size-4" aria-hidden="true" /> Ingresar al Sistema
          </button>
        </form>
      </div>
    </div>
  )
}
