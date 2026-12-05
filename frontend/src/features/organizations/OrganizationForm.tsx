import { useState, type FormEvent } from 'react'
import { Dialog } from '../../ui/Dialog'
import { Field, TextArea, TextInput } from '../../ui/fields'
import { useSaveOrganization, type Organization } from './api'

type Props = { open: boolean; onOpenChange: (open: boolean) => void; organization?: Organization }

/** Add or edit an organization (R1). */
export function OrganizationForm({ open, onOpenChange, organization }: Props) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={organization ? 'Edit organization' : 'Add organization'}
    >
      {open && <FormBody organization={organization} onDone={() => onOpenChange(false)} />}
    </Dialog>
  )
}

function FormBody({ organization, onDone }: { organization?: Organization; onDone: () => void }) {
  const [form, setForm] = useState({
    name: organization?.name ?? '',
    website: organization?.website ?? '',
    industry: organization?.industry ?? '',
    notes: organization?.notes ?? '',
  })
  const [nameError, setNameError] = useState('')
  const save = useSaveOrganization()
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return setNameError('Enter a name')
    save.mutate({ id: organization?.id, body: form }, { onSuccess: onDone })
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <Field label="Name" htmlFor="org-name" required error={nameError}>
        <TextInput
          id="org-name"
          value={form.name}
          onChange={(e) => {
            set('name')(e)
            setNameError('')
          }}
          data-autofocus
        />
      </Field>
      <div className="form-row">
        <Field label="Website" htmlFor="org-website">
          <TextInput id="org-website" value={form.website} onChange={set('website')} />
        </Field>
        <Field label="Industry" htmlFor="org-industry">
          <TextInput id="org-industry" value={form.industry} onChange={set('industry')} />
        </Field>
      </div>
      <Field label="Notes" htmlFor="org-notes">
        <TextArea id="org-notes" value={form.notes} onChange={set('notes')} />
      </Field>
      {save.error && <p className="error-banner">{save.error.message}</p>}
      <div className="dialog-actions">
        <button type="button" className="btn ghost" onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className="btn primary" disabled={save.isPending}>
          {organization ? 'Save changes' : 'Add organization'}
        </button>
      </div>
    </form>
  )
}
