import { Pencil, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'

type Props = {
  title: string
  tags?: ReactNode
  facts: { label: string; value: ReactNode }[]
  createdBy: string
  onEdit: () => void
  onDelete: () => void
}

/** The heading panel of a record page: name, key facts, who added it (U11), Edit and Delete. */
export function RecordHead({ title, tags, facts, createdBy, onEdit, onDelete }: Props) {
  return (
    <section className="panel record-head">
      <div className="record-title">
        <h1>{title}</h1>
        {tags}
        <div className="actions">
          <button type="button" className="btn" onClick={onEdit}>
            <Pencil size={15} /> Edit
          </button>
          <button type="button" className="btn danger" onClick={onDelete}>
            <Trash2 size={15} /> Delete
          </button>
        </div>
      </div>
      <dl className="facts">
        {facts.map((fact) => (
          <div key={fact.label}>
            <dt>{fact.label}</dt>
            <dd>{fact.value ?? <span className="muted">Not set</span>}</dd>
          </div>
        ))}
        <div>
          <dt>Added by</dt>
          <dd>{createdBy}</dd>
        </div>
      </dl>
    </section>
  )
}
