import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { longDate } from '../../lib/format'
import { LinkList } from '../../ui/LinkList'
import { Money } from '../../ui/Money'
import { RecordHead } from '../../ui/RecordHead'
import { Timeline } from '../activities/Timeline'
import { useDeal } from './api'
import { DealForm } from './DealForm'
import { DeleteDeal } from './DeleteDeal'
import { LateTag } from './LateTag'
import { StageBadge } from './StageBadge'

export function DealPage() {
  const id = Number(useParams().id)
  const { data: deal, error } = useDeal(id)
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const navigate = useNavigate()

  return (
    <main className="main">
      <Link className="back-link" to="/deals">
        <ArrowLeft size={14} /> Deals
      </Link>
      {error && <p className="error-banner">{error.message}</p>}
      {deal && (
        <>
          <RecordHead
            title={deal.name}
            tags={
              <>
                {<StageBadge stage={deal.stage} />}
                {deal.late && <LateTag />}
              </>
            }
            facts={[
              { label: 'Value', value: <Money value={deal.value} /> },
              { label: 'Probability', value: <span className="mono">{deal.probability}%</span> },
              {
                label: 'Expected revenue',
                value: <Money value={deal.expected_revenue} className="primary-text" />,
              },
              {
                label: 'Close date',
                value: deal.close_date && (
                  <span className={`mono${deal.late ? ' alert-text' : ''}`}>
                    {longDate(deal.close_date)}
                  </span>
                ),
              },
              {
                label: 'Organization',
                value: deal.organization_id ? (
                  <Link className="link" to={`/organizations/${deal.organization_id}`}>
                    {deal.organization_name}
                  </Link>
                ) : (
                  <span className="muted">No organization</span>
                ),
              },
              {
                label: 'Main contact',
                value: deal.contact_id && (
                  <Link className="link" to={`/contacts/${deal.contact_id}`}>
                    {deal.contact_name}
                  </Link>
                ),
              },
            ]}
            createdBy={deal.created_by}
            onEdit={() => setEditing(true)}
            onDelete={() => setDeleting(true)}
          />
          <div className="record-grid">
            <div className="stack">
              <LinkList
                title="Organization"
                emptyText="No organization. Edit the deal to choose one."
                items={
                  deal.organization_id
                    ? [
                        {
                          key: deal.organization_id,
                          to: `/organizations/${deal.organization_id}`,
                          title: deal.organization_name ?? '',
                        },
                      ]
                    : []
                }
              />
              <LinkList
                title="Main contact"
                emptyText="No main contact. Edit the deal to choose one."
                items={
                  deal.contact_id
                    ? [
                        {
                          key: deal.contact_id,
                          to: `/contacts/${deal.contact_id}`,
                          title: deal.contact_name ?? '',
                        },
                      ]
                    : []
                }
              />
            </div>
            <Timeline
              entries={deal.timeline}
              context={{
                kind: 'deal',
                id: deal.id,
                contactId: deal.contact_id,
                contactName: deal.contact_name,
              }}
            />
          </div>
          <DealForm open={editing} onOpenChange={setEditing} deal={deal} />
          <DeleteDeal
            deal={deleting ? deal : null}
            onClose={() => setDeleting(false)}
            onDeleted={() => navigate('/deals')}
          />
        </>
      )}
    </main>
  )
}
