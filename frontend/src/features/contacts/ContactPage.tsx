import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { cardDate } from '../../lib/format'
import { LinkList } from '../../ui/LinkList'
import { Money } from '../../ui/Money'
import { RecordHead } from '../../ui/RecordHead'
import { Timeline } from '../activities/Timeline'
import { StageBadge } from '../deals/StageBadge'
import { useContact } from './api'
import { ContactForm } from './ContactForm'
import { DeleteContact } from './DeleteContact'
import { StatusTag } from './StatusTag'

export function ContactPage() {
  const id = Number(useParams().id)
  const { data: contact, error } = useContact(id)
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const navigate = useNavigate()

  return (
    <main className="main">
      <Link className="back-link" to="/contacts">
        <ArrowLeft size={14} /> Contacts
      </Link>
      {error && <p className="error-banner">{error.message}</p>}
      {contact && (
        <>
          <RecordHead
            title={contact.name}
            tags={<StatusTag status={contact.status} />}
            facts={[
              { label: 'Job title', value: contact.job_title },
              {
                label: 'Organization',
                value: contact.organization && (
                  <Link className="link" to={`/organizations/${contact.organization.id}`}>
                    {contact.organization.name}
                  </Link>
                ),
              },
              {
                label: 'Email',
                value: contact.email && (
                  <a className="link" href={`mailto:${contact.email}`}>
                    {contact.email}
                  </a>
                ),
              },
              {
                label: 'Phone',
                value: contact.phone && <span className="mono">{contact.phone}</span>,
              },
            ]}
            createdBy={contact.created_by}
            onEdit={() => setEditing(true)}
            onDelete={() => setDeleting(true)}
          />
          <div className="record-grid">
            <div className="stack">
              <LinkList
                title="Organization"
                emptyText="No organization. Edit the contact to choose one."
                items={
                  contact.organization
                    ? [
                        {
                          key: contact.organization.id,
                          to: `/organizations/${contact.organization.id}`,
                          title: contact.organization.name,
                        },
                      ]
                    : []
                }
              />
              <LinkList
                title="Deals"
                emptyText="Not the main contact on any deal."
                items={contact.deals.map((d) => ({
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
            <Timeline entries={contact.timeline} context={{ kind: 'contact', id: contact.id }} />
          </div>
          <ContactForm open={editing} onOpenChange={setEditing} contact={contact} />
          <DeleteContact
            contact={deleting ? contact : null}
            onClose={() => setDeleting(false)}
            onDeleted={() => navigate('/contacts')}
          />
        </>
      )}
    </main>
  )
}
