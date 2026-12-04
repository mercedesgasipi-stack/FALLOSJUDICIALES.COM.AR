import { Power, Scale } from 'lucide-react'

export function AppHeader({ onLogout }: { onLogout: () => void }) {
  return (
    <header className="sticky top-0 z-30 bg-nav text-nav-foreground shadow-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Scale className="size-5 text-ring" aria-hidden="true" />
          <span className="text-lg font-bold tracking-wide">Gestor de Fallos Judiciales</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="hidden items-center gap-2 rounded-full border border-primary/50 bg-primary/15 px-3 py-1 text-xs text-ring sm:flex">
            <span className="size-2 animate-pulse rounded-full bg-success" aria-hidden="true" /> Sistema Privado
          </span>
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-1 text-sm text-nav-muted transition hover:text-nav-foreground"
          >
            <Power className="size-4" aria-hidden="true" /> Salir
          </button>
        </div>
      </div>
    </header>
  )
}
