import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { DataTable, type Column } from '../../ui/DataTable'
import { Segmented } from '../../ui/fields'
import { SearchBox } from '../../ui/SearchBox'
import { useContacts, type Contact, type Status } from './api'
import { ContactForm } from './ContactForm'
import { DeleteContact } from './DeleteContact'
import { STATUS_LABEL, StatusTag } from './StatusTag'

const columns: Column<Contact>[] = [
  {
    id: 'name',
    header: 'Name',
    value: (c) => c.name,
    cell: (c) => <span className="cell-strong">{c.name}</span>,
  },
  {
    id: 'organization',
    header: 'Organization',
    value: (c) => c.organization_name,
    cell: (c) => c.organization_name ?? <span className="muted">No organization</span>,
  },
  { id: 'job', header: 'Job title', value: (c) => c.job_title },
  {
    id: 'email',
    header: 'Email',
    value: (c) => c.email,
    cell: (c) => <span className="muted">{c.email}</span>,
  },
  {
    id: 'phone',
    header: 'Phone',
    value: (c) => c.phone,
    cell: (c) => <span className="mono small">{c.phone}</span>,
  },
  {
    id: 'status',
    header: 'Status',
    value: (c) => STATUS_LABEL[c.status],
    cell: (c) => <StatusTag status={c.status} />,
  },
]

const filters = [
  { value: 'all', label: 'All' },
  ...Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label })),
]

export function ContactsPage() {
  const [status, setStatus] = useState<'all' | Status>('all')
  const { data = [], error } = useContacts(status === 'all' ? undefined : status)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Contact | null>(null)
  const [adding, setAdding] = useState(false)
  const [deleting, setDeleting] = useState<Contact | null>(null)
  const navigate = useNavigate()

  return (
    <main className="main">
      <div className="page-head">
        <h1>Contacts</h1>
        <div className="actions">
          <Segmented
            label="Status"
            value={status}
            onChange={(v) => setStatus(v as 'all' | Status)}
            options={filters}
          />
          <SearchBox value={search} onChange={setSearch} placeholder="Search contacts" />
          <button type="button" className="btn primary" onClick={() => setAdding(true)}>
            <Plus size={16} /> Add contact
          </button>
        </div>
      </div>
      {error && <p className="error-banner">{error.message}</p>}
      <DataTable
        rows={data}
        columns={columns}
        search={search}
        onClearSearch={() => setSearch('')}
        rowLabel={(c) => c.name}
        onOpen={(c) => navigate(`/contacts/${c.id}`)}
        onEdit={setEditing}
        onDelete={setDeleting}
        emptyText={
          status === 'all'
            ? 'No contacts yet. Add the people you deal with.'
            : `No contacts with the ${STATUS_LABEL[status].toLowerCase()} status.`
        }
        initialSort={[{ id: 'name', desc: false }]}
      />
      <ContactForm
        open={adding || editing !== null}
        onOpenChange={() => {
          setAdding(false)
          setEditing(null)
        }}
        contact={editing ?? undefined}
      />
      <DeleteContact contact={deleting} onClose={() => setDeleting(null)} />
    </main>
  )
}
