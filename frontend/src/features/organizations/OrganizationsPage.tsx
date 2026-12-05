import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { DataTable, type Column } from '../../ui/DataTable'
import { SearchBox } from '../../ui/SearchBox'
import { useOrganizations, type OrganizationRow } from './api'
import { DeleteOrganization } from './DeleteOrganization'
import { OrganizationForm } from './OrganizationForm'

const columns: Column<OrganizationRow>[] = [
  {
    id: 'name',
    header: 'Name',
    value: (o) => o.name,
    cell: (o) => <span className="cell-strong">{o.name}</span>,
  },
  { id: 'industry', header: 'Industry', value: (o) => o.industry },
  {
    id: 'website',
    header: 'Website',
    value: (o) => o.website,
    cell: (o) => <span className="muted">{o.website}</span>,
  },
  {
    id: 'contacts',
    header: 'Contacts',
    value: (o) => o.contact_count,
    align: 'right',
    cell: (o) => <span className="mono">{o.contact_count}</span>,
  },
  {
    id: 'deals',
    header: 'Deals',
    value: (o) => o.deal_count,
    align: 'right',
    cell: (o) => <span className="mono">{o.deal_count}</span>,
  },
]

export function OrganizationsPage() {
  const { data = [], error } = useOrganizations()
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<OrganizationRow | null>(null)
  const [adding, setAdding] = useState(false)
  const [deleting, setDeleting] = useState<OrganizationRow | null>(null)
  const navigate = useNavigate()

  return (
    <main className="main">
      <div className="page-head">
        <h1>Organizations</h1>
        <div className="actions">
          <SearchBox value={search} onChange={setSearch} placeholder="Search organizations" />
          <button type="button" className="btn primary" onClick={() => setAdding(true)}>
            <Plus size={16} /> Add organization
          </button>
        </div>
      </div>
      {error && <p className="error-banner">{error.message}</p>}
      <DataTable
        rows={data}
        columns={columns}
        search={search}
        onClearSearch={() => setSearch('')}
        rowLabel={(o) => o.name}
        onOpen={(o) => navigate(`/organizations/${o.id}`)}
        onEdit={setEditing}
        onDelete={setDeleting}
        emptyText="No organizations yet. Add the companies you work with."
        initialSort={[{ id: 'name', desc: false }]}
      />
      <OrganizationForm
        open={adding || editing !== null}
        onOpenChange={() => {
          setAdding(false)
          setEditing(null)
        }}
        organization={editing ?? undefined}
      />
      <DeleteOrganization organization={deleting} onClose={() => setDeleting(null)} />
    </main>
  )
}
