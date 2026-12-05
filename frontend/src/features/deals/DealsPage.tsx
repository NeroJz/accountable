import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { longDate } from '../../lib/format'
import { DataTable, type Column } from '../../ui/DataTable'
import { Money } from '../../ui/Money'
import { SearchBox } from '../../ui/SearchBox'
import { useDeals, type Deal } from './api'
import { DealForm } from './DealForm'
import { DeleteDeal } from './DeleteDeal'
import { LateTag } from './LateTag'
import { StageBadge } from './StageBadge'
import { STAGE_LABEL, STAGES } from './stages'

const columns: Column<Deal>[] = [
  {
    id: 'name',
    header: 'Name',
    value: (d) => d.name,
    cell: (d) => <span className="cell-strong">{d.name}</span>,
  },
  {
    id: 'organization',
    header: 'Organization',
    value: (d) => d.organization_name,
    cell: (d) => d.organization_name ?? <span className="muted">No organization</span>,
  },
  { id: 'contact', header: 'Contact', value: (d) => d.contact_name },
  {
    id: 'stage',
    header: 'Stage',
    value: (d) => `${STAGES.indexOf(d.stage)} ${STAGE_LABEL[d.stage]}`,
    cell: (d) => <StageBadge stage={d.stage} />,
  },
  {
    id: 'value',
    header: 'Value USD',
    value: (d) => d.value,
    align: 'right',
    cell: (d) => <Money value={d.value} />,
  },
  {
    id: 'probability',
    header: 'Prob.',
    value: (d) => d.probability,
    align: 'right',
    cell: (d) => <span className="mono">{d.probability}%</span>,
  },
  {
    id: 'close',
    header: 'Close date',
    value: (d) => d.close_date,
    cell: (d) => (
      <span className="cell-tags">
        <span className={`mono small${d.late ? ' alert-text' : ''}`}>
          {d.close_date ? longDate(d.close_date) : ''}
        </span>
        {d.late && <LateTag />}
      </span>
    ),
  },
]

export function DealsPage() {
  const { data = [], error } = useDeals()
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Deal | null>(null)
  const [adding, setAdding] = useState(false)
  const [deleting, setDeleting] = useState<Deal | null>(null)
  const navigate = useNavigate()

  return (
    <main className="main">
      <div className="page-head">
        <h1>Deals</h1>
        <div className="actions">
          <SearchBox value={search} onChange={setSearch} placeholder="Search deals" />
          <button type="button" className="btn primary" onClick={() => setAdding(true)}>
            <Plus size={16} /> Add deal
          </button>
        </div>
      </div>
      {error && <p className="error-banner">{error.message}</p>}
      <DataTable
        rows={data}
        columns={columns}
        search={search}
        onClearSearch={() => setSearch('')}
        rowLabel={(d) => d.name}
        onOpen={(d) => navigate(`/deals/${d.id}`)}
        onEdit={setEditing}
        onDelete={setDeleting}
        emptyText="No deals yet. Add one, or add it straight into a pipeline column."
        initialSort={[{ id: 'name', desc: false }]}
      />
      <DealForm
        open={adding || editing !== null}
        onOpenChange={() => {
          setAdding(false)
          setEditing(null)
        }}
        deal={editing ?? undefined}
      />
      <DeleteDeal deal={deleting} onClose={() => setDeleting(null)} />
    </main>
  )
}
