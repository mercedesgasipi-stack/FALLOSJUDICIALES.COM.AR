import { Eye, FileText, FolderOpen, Pencil, Trash2 } from 'lucide-react'
import type { Fallo } from '@/lib/fallos'

type Props = {
  fallos: Fallo[]
  onView: (fallo: Fallo) => void
  onEdit: (fallo: Fallo) => void
  onDelete: (fallo: Fallo) => void
}

export function FallosTable({ fallos, onView, onEdit, onDelete }: Props) {
  return (
    <div className="flex-1 overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-secondary-foreground">
          <thead className="border-b border-border bg-secondary text-xs font-semibold uppercase text-muted-foreground">
            <tr>
              <th scope="col" className="px-6 py-3">Carátula / Expediente</th>
              <th scope="col" className="px-6 py-3">Tribunal</th>
              <th scope="col" className="px-6 py-3">Fecha</th>
              <th scope="col" className="px-6 py-3">Archivo</th>
              <th scope="col" className="px-6 py-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {fallos.map((f) => (
              <tr key={f.id} className="transition hover:bg-secondary">
                <td className="px-6 py-4 font-semibold text-foreground">
                  {f.title}
                  {f.summary && <div className="mt-0.5 text-xs font-normal text-muted-foreground">{f.summary}</div>}
                </td>
                <td className="px-6 py-4">{f.court}</td>
                <td className="px-6 py-4 font-mono text-xs">{f.date}</td>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-destructive/20 bg-destructive-soft px-2.5 py-1 text-xs font-medium text-destructive">
                    <FileText className="size-3.5" aria-hidden="true" /> {f.fileName}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => onView(f)}
                      className="rounded p-1.5 text-muted-foreground transition hover:bg-primary-soft hover:text-primary"
                      aria-label={`Visualizar ${f.fileName}`}
                      title="Visualizar"
                    >
                      <Eye className="size-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(f)}
                      className="rounded p-1.5 text-muted-foreground transition hover:bg-primary-soft hover:text-primary"
                      aria-label={`Editar ${f.title}`}
                      title="Editar"
                    >
                      <Pencil className="size-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(f)}
                      className="rounded p-1.5 text-muted-foreground transition hover:bg-destructive-soft hover:text-destructive"
                      aria-label={`Eliminar ${f.title}`}
                      title="Eliminar"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {fallos.length === 0 && (
        <div className="flex flex-col items-center p-12 text-center">
          <FolderOpen className="mb-3 size-10 text-muted" aria-hidden="true" />
          <p className="font-medium text-muted-foreground">No se encontraron fallos cargados en esta carpeta.</p>
        </div>
      )}
    </div>
  )
}
