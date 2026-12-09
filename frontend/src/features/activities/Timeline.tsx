import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { dateTime, longDate, teamToday } from '../../lib/format'
import { ConfirmDelete } from '../../ui/ConfirmDelete'
import { StageBadge } from '../deals/StageBadge'
import { ActivityForm, type LogContext } from './ActivityForm'
import { ActivityIcon } from './ActivityIcon'
import { useDeleteActivity, useSaveActivity, type Activity } from './api'

type Props = { entries: Activity[]; context: LogContext }

/** Everything linked to a contact or deal, newest first, with Log activity (A1 to A5). */
export function Timeline({ entries, context }: Props) {
  const [logging, setLogging] = useState(false)
  const [editing, setEditing] = useState<Activity | null>(null)
  const [deleting, setDeleting] = useState<Activity | null>(null)
  const remove = useDeleteActivity()
  const today = teamToday()

  return (
    <section className="panel timeline-panel">
      <div className="panel-head">
        <div>
          <h2>Timeline</h2>
          <p>Activities, follow-ups and stage changes, newest first</p>
        </div>
        <button type="button" className="btn primary" onClick={() => setLogging(true)}>
          <Plus size={16} /> Log activity
        </button>
      </div>
      {entries.length === 0 && (
        <p className="empty">Nothing logged yet. Log a call, email or note to start the history.</p>
      )}
      <ol className="timeline">
        {entries.map((entry) => {
          const overdue =
            !entry.done && entry.follow_up_date !== null && entry.follow_up_date < today
          return (
            <li key={entry.id} className="timeline-entry">
              <ActivityIcon type={entry.type} />
              <div className="timeline-body">
                {entry.type === 'stage_change' && entry.from_stage && entry.to_stage ? (
                  <p className="cell-tags">
                    <StageBadge stage={entry.from_stage} /> → <StageBadge stage={entry.to_stage} />
                  </p>
                ) : (
                  <p className="timeline-text">{entry.description}</p>
                )}
                <p className="small muted">
                  <span className="mono">{dateTime(entry.occurred_at)}</span>
                  <span className="sep">·</span>
                  Added by {entry.created_by}
                  {context.kind === 'contact' && entry.deal_id && (
                    <>
                      <span className="sep">·</span>
                      <Link className="link" to={`/deals/${entry.deal_id}`}>
                        {entry.deal_name}
                      </Link>
                    </>
                  )}
                  {context.kind === 'deal' && entry.contact_id && (
                    <>
                      <span className="sep">·</span>
                      <Link className="link" to={`/contacts/${entry.contact_id}`}>
                        {entry.contact_name}
                      </Link>
                    </>
                  )}
                </p>
                {entry.follow_up_date && (
                  <FollowUpCheck
                    key={`${entry.id}-${entry.done}`}
                    entry={entry}
                    overdue={overdue}
                  />
                )}
              </div>
              {entry.type !== 'stage_change' && (
                <div className="timeline-actions">
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Edit activity: ${entry.description}`}
                    onClick={() => setEditing(entry)}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn danger"
                    aria-label={`Delete activity: ${entry.description}`}
                    onClick={() => setDeleting(entry)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ol>
      <ActivityForm open={logging} onOpenChange={setLogging} context={context} />
      <ActivityForm
        open={editing !== null}
        onOpenChange={() => setEditing(null)}
        context={context}
        activity={editing ?? undefined}
      />
      {deleting && (
        <ConfirmDelete
          open
          onOpenChange={(open) => !open && setDeleting(null)}
          name="this activity"
          consequences={`"${deleting.description}" will be removed from every timeline.`}
          pending={remove.isPending}
          onConfirm={() => remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
        />
      )}
    </section>
  )
}

/** A follow-up's Done checkbox. It shows the new state at once and goes back if saving fails (A5). */
function FollowUpCheck({ entry, overdue }: { entry: Activity; overdue: boolean }) {
  const save = useSaveActivity()
  const [done, setDone] = useState(entry.done)
  return (
    <label className={`follow-up${overdue && !done ? ' overdue' : ''}${done ? ' done' : ''}`}>
      <input
        type="checkbox"
        checked={done}
        onChange={(e) => {
          const next = e.target.checked
          setDone(next)
          save.mutate({ id: entry.id, body: { done: next } }, { onError: () => setDone(!next) })
        }}
      />
      Follow up by <span className="mono">{longDate(entry.follow_up_date!)}</span>
      {done ? ' · Done' : overdue ? ' · Overdue' : ''}
    </label>
  )
}
