import { format, parseISO } from 'date-fns'
import { useState } from 'react'
import { Link } from 'react-router'
import { dateTime, dayMonth } from '../../lib/format'
import { ActivityIcon } from '../activities/ActivityIcon'
import { useSaveActivity, type Activity } from '../activities/api'
import { StageBadge } from '../deals/StageBadge'
import type { Dashboard } from './api'

/** The record an entry links to: its deal if it has one, else its contact. */
function RecordLink({ entry }: { entry: Activity }) {
  if (entry.deal_id)
    return (
      <Link className="link small" to={`/deals/${entry.deal_id}`}>
        {entry.deal_name}
      </Link>
    )
  if (entry.contact_id)
    return (
      <Link className="link small" to={`/contacts/${entry.contact_id}`}>
        {entry.contact_name}
      </Link>
    )
  return null
}

function FollowUp({ entry, overdue }: { entry: Activity; overdue: boolean }) {
  const save = useSaveActivity()
  const [done, setDone] = useState(false)
  return (
    <li className={`task${overdue ? ' over' : ''}`}>
      <input
        type="checkbox"
        className="box"
        aria-label={`Mark done: ${entry.description}`}
        checked={done}
        disabled={done}
        onChange={() => {
          setDone(true)
          save.mutate({ id: entry.id, body: { done: true } }, { onError: () => setDone(false) })
        }}
      />
      <div>
        <b>{entry.description}</b>
        <RecordLink entry={entry} />
        <span className="small muted by">Added by {entry.created_by}</span>
      </div>
      <span className="d mono">{dayMonth(entry.follow_up_date!)}</span>
    </li>
  )
}

/** The white column on the right: follow-ups due and recent activity (D6, D7). */
export function TodayColumn({ data }: { data: Dashboard }) {
  const { overdue, upcoming } = data.follow_ups
  return (
    <aside className="today" aria-label="Today">
      <h2>Today, {format(parseISO(data.today), 'd MMM')}</h2>

      <h3 className="sec alert-text">
        <span>Overdue</span>
        <span className="mono">{overdue.length}</span>
      </h3>
      {overdue.length === 0 ? (
        <p className="small muted">Nothing overdue.</p>
      ) : (
        <ul className="tasks">
          {overdue.map((a) => (
            <FollowUp key={a.id} entry={a} overdue />
          ))}
        </ul>
      )}

      <h3 className="sec">
        <span>Next 7 days</span>
        <span className="mono">{upcoming.length}</span>
      </h3>
      {upcoming.length === 0 ? (
        <p className="small muted">No follow-ups due. Log one from a contact or deal.</p>
      ) : (
        <ul className="tasks">
          {upcoming.map((a) => (
            <FollowUp key={a.id} entry={a} overdue={false} />
          ))}
        </ul>
      )}

      <h3 className="sec">
        <span>Recent activity</span>
        <span>Latest {data.recent.length}</span>
      </h3>
      {data.recent.length === 0 && <p className="small muted">Nothing logged yet.</p>}
      <ul className="acts">
        {data.recent.map((entry) => (
          <li key={entry.id} className="act">
            <ActivityIcon type={entry.type} />
            <div>
              {entry.type === 'stage_change' && entry.from_stage && entry.to_stage ? (
                <>
                  {/* A deleted deal leaves its stage changes linked to the contact only. */}
                  {entry.deal_id ? (
                    <Link className="act-title" to={`/deals/${entry.deal_id}`}>
                      {entry.deal_name}
                    </Link>
                  ) : (
                    <RecordLink entry={entry} />
                  )}
                  <p className="cell-tags">
                    <StageBadge stage={entry.from_stage} /> → <StageBadge stage={entry.to_stage} />
                  </p>
                  <p className="w mono">{dateTime(entry.occurred_at)}</p>
                  <p className="small muted">Added by {entry.created_by}</p>
                </>
              ) : (
                <>
                  <p className="act-title">{entry.description}</p>
                  <p>
                    <RecordLink entry={entry} />
                    <span className="sep">·</span>
                    <span className="w mono">{dateTime(entry.occurred_at)}</span>
                  </p>
                  <p className="small muted">Added by {entry.created_by}</p>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </aside>
  )
}
