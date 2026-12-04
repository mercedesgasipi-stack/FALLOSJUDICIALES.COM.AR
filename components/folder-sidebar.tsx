'use client'

import { CloudUpload, Folder, FolderOpen } from 'lucide-react'
import { cn } from '@/lib/utils'
import { type FolderPath, ROOT_FOLDERS, SUBFOLDER_NAME, rootOf, subfolderOf } from '@/lib/fallos'

type Props = {
  current: FolderPath
  counts: Record<string, number>
  onSelect: (folder: FolderPath) => void
  onUpload: () => void
}

export function FolderSidebar({ current, counts, onSelect, onUpload }: Props) {
  return (
    <aside className="h-fit w-full shrink-0 rounded-xl border border-border bg-card p-4 shadow-sm md:w-72">
      <div className="mb-4 border-b border-border pb-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Carpeta Seleccionada</h2>
      </div>

      <nav aria-label="Carpetas" className="flex flex-col gap-1">
        {ROOT_FOLDERS.map((root) => {
          const sub = subfolderOf(root)
          const expanded = rootOf(current) === root
          return (
            <div key={root} className="flex flex-col gap-1">
              <FolderButton
                label={root}
                count={counts[root] ?? 0}
                active={current === root}
                open={expanded}
                onClick={() => onSelect(root)}
              />
              {expanded && (
                <div className="ml-4 border-l border-border pl-2">
                  <FolderButton
                    label={SUBFOLDER_NAME}
                    count={counts[sub] ?? 0}
                    active={current === sub}
                    open={current === sub}
                    onClick={() => onSelect(sub)}
                    nested
                  />
                </div>
              )}
            </div>
          )
        })}
      </nav>

      <div className="mt-6 border-t border-border pt-4">
        <button
          type="button"
          onClick={onUpload}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow transition hover:bg-primary/90"
        >
          <CloudUpload className="size-4" aria-hidden="true" /> Cargar Nuevo Fallo
        </button>
      </div>
    </aside>
  )
}

function FolderButton({
  label,
  count,
  active,
  open,
  nested,
  onClick,
}: {
  label: string
  count: number
  active: boolean
  open: boolean
  nested?: boolean
  onClick: () => void
}) {
  const Icon = open ? FolderOpen : Folder
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex w-full items-center justify-between rounded-lg border-l-4 border-transparent px-3 py-2.5 text-left text-sm font-medium text-secondary-foreground transition hover:bg-accent',
        nested && 'py-2 text-xs',
        active && 'border-primary bg-nav text-nav-foreground hover:bg-nav',
      )}
    >
      <span className="flex items-center gap-2.5">
        <Icon className={cn('text-folder', nested ? 'size-3.5' : 'size-4')} aria-hidden="true" />
        {label}
      </span>
      <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-bold text-accent-foreground">{count}</span>
    </button>
  )
}
