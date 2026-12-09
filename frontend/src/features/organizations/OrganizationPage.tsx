import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { cardDate } from '../../lib/format'
import { LinkList } from '../../ui/LinkList'
import { Money } from '../../ui/Money'
import { RecordHead } from '../../ui/RecordHead'
import { StatusTag } from '../contacts/StatusTag'
import type { Status } from '../contacts/api'
import { StageBadge } from '../deals/StageBadge'
import { useOrganization } from './api'
import { DeleteOrganization } from './DeleteOrganization'
import { OrganizationForm } from './OrganizationForm'

export function OrganizationPage() {
  const id = Number(useParams().id)
  const { data: org, error } = useOrganization(id)
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const navigate = useNavigate()

  return (
    <main className="main">
      <Link className="back-link" to="/organizations">
        <ArrowLeft size={14} /> Organizations
      </Link>
      {error && <p className="error-banner">{error.message}</p>}
      {org && (
        <>
          <RecordHead
            title={org.name}
            facts={[
              { label: 'Industry', value: org.industry },
              { label: 'Website', value: org.website },
              { label: 'Notes', value: org.notes },
            ]}
            createdBy={org.created_by}
            onEdit={() => setEditing(true)}
            onDelete={() => setDeleting(true)}
          />
          <div className="record-grid">
            <LinkList
              title="Contacts"
              emptyText="No contacts yet. Add one from Contacts and choose this organization."
              items={org.contacts.map((c) => ({
                key: c.id,
                to: `/contacts/${c.id}`,
                title: c.name,
                meta: [c.job_title, c.email].filter(Boolean).join(' · '),
                aside: <StatusTag status={c.status as Status} />,
              }))}
            />
            <LinkList
              title="Deals"
              emptyText="No deals yet. Add one from Deals or the Pipeline."
              items={org.deals.map((d) => ({
                key: d.id,
                to: `/deals/${d.id}`,
                title: d.name,
                meta: (
                  <>
                    <Money value={d.value} />
                    {d.close_date && (
                      <span className={`mono${d.late ? ' alert-text' : ''}`}>
                        {' '}
                        · {d.late ? 'Late · ' : ''}
                        {cardDate(d.close_date)}
                      </span>
                    )}
                  </>
                ),
                aside: <StageBadge stage={d.stage} />,
              }))}
            />
          </div>
          <OrganizationForm open={editing} onOpenChange={setEditing} organization={org} />
          <DeleteOrganization
            organization={deleting ? org : null}
            onClose={() => setDeleting(false)}
            onDeleted={() => navigate('/organizations')}
          />
        </>
      )}
    </main>
  )
}
