import { format } from 'date-fns'
import { useState, type FormEvent } from 'react'
import { Dialog } from '../../ui/Dialog'
import { Field, Segmented, TextArea, TextInput } from '../../ui/fields'
import { useSaveActivity, type Activity, type ActivityInput } from './api'

/** The record an activity is logged from. */
export type LogContext =
  | { kind: 'contact'; id: number }
  | { kind: 'deal'; id: number; contactId: number | null; contactName: string | null }

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  context: LogContext
  activity?: Activity
}

const TYPES = [
  { value: 'note', label: 'Note' },
  { value: 'call', label: 'Call' },
  { value: 'email', label: 'Email' },
]

/** Log or edit an activity, with an optional follow-up date (A1, A2). */
export function ActivityForm({ open, onOpenChange, context, activity }: Props) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={activity ? 'Edit activity' : 'Log activity'}
    >
      {open && (
        <FormBody context={context} activity={activity} onDone={() => onOpenChange(false)} />
      )}
    </Dialog>
  )
}

function FormBody({
  context,
  activity,
  onDone,
}: {
  context: LogContext
  activity?: Activity
  onDone: () => void
}) {
  const [form, setForm] = useState({
    type: (activity?.type ?? 'note') as ActivityInput['type'],
    description: activity?.description ?? '',
    occurred_at: (activity?.occurred_at ?? format(new Date(), "yyyy-MM-dd'T'HH:mm")).slice(0, 16),
    follow_up_date: activity?.follow_up_date ?? '',
  })
  const [linkContact, setLinkContact] = useState(true)
  const [error, setError] = useState('')
  const save = useSaveActivity()
  const set = (changes: Partial<typeof form>) => setForm((f) => ({ ...f, ...changes }))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!form.description.trim()) return setError('Enter a description')
    const body: Partial<ActivityInput> = { ...form, follow_up_date: form.follow_up_date || null }
    if (!activity) {
      body.contact_id =
        context.kind === 'contact' ? context.id : linkContact ? context.contactId : null
      body.deal_id = context.kind === 'deal' ? context.id : null
    }
    save.mutate({ id: activity?.id, body }, { onSuccess: onDone })
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <Field label="Type" htmlFor="activity-type">
        <Segmented
          label="Type"
          value={form.type}
          onChange={(v) => set({ type: v as ActivityInput['type'] })}
          options={TYPES}
        />
      </Field>
      <Field label="Description" htmlFor="activity-description" required error={error}>
        <TextArea
          id="activity-description"
          value={form.description}
          onChange={(e) => {
            set({ description: e.target.value })
            setError('')
          }}
          data-autofocus
        />
      </Field>
      <div className="form-row">
        <Field label="When it happened" htmlFor="activity-when">
          <TextInput
            id="activity-when"
            type="datetime-local"
            value={form.occurred_at}
            onChange={(e) => set({ occurred_at: e.target.value })}
          />
        </Field>
        <Field label="Follow-up date" htmlFor="activity-follow-up">
          <TextInput
            id="activity-follow-up"
            type="date"
            value={form.follow_up_date}
            onChange={(e) => set({ follow_up_date: e.target.value })}
          />
        </Field>
      </div>
      {!activity && context.kind === 'deal' && context.contactId !== null && (
        <label className="check">
          <input
            type="checkbox"
            checked={linkContact}
            onChange={(e) => setLinkContact(e.target.checked)}
          />
          Also link to {context.contactName}
        </label>
      )}
      {save.error && <p className="error-banner">{save.error.message}</p>}
      <div className="dialog-actions">
        <button type="button" className="btn ghost" onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className="btn primary" disabled={save.isPending}>
          {activity ? 'Save changes' : 'Log activity'}
        </button>
      </div>
    </form>
  )
}
