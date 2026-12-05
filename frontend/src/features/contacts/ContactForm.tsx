import { useState, type FormEvent } from 'react'
import { Dialog } from '../../ui/Dialog'
import { EntityPicker } from '../../ui/EntityPicker'
import { Field, SelectField, TextInput } from '../../ui/fields'
import { useOrganizations } from '../organizations/api'
import { useSaveContact, type Contact, type ContactInput, type Status } from './api'
import { STATUS_LABEL } from './StatusTag'

type Props = { open: boolean; onOpenChange: (open: boolean) => void; contact?: Contact }

/** Add or edit a contact (R2). The organization is optional; status starts as lead. */
export function ContactForm({ open, onOpenChange, contact }: Props) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={contact ? 'Edit contact' : 'Add contact'}
    >
      {open && <FormBody contact={contact} onDone={() => onOpenChange(false)} />}
    </Dialog>
  )
}

/** The form's starting values: the contact's own, or blanks for a new lead. */
function initialForm(contact?: Contact): ContactInput {
  return {
    name: contact?.name ?? '',
    email: contact?.email ?? '',
    phone: contact?.phone ?? '',
    job_title: contact?.job_title ?? '',
    organization_id: contact?.organization_id ?? null,
    status: contact?.status ?? 'lead',
  }
}

function FormBody({ contact, onDone }: { contact?: Contact; onDone: () => void }) {
  const [form, setForm] = useState<ContactInput>(() => initialForm(contact))
  const [nameError, setNameError] = useState('')
  const save = useSaveContact()
  const set = <K extends keyof ContactInput>(key: K, value: ContactInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return setNameError('Enter a name')
    save.mutate({ id: contact?.id, body: form }, { onSuccess: onDone })
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <Field label="Name" htmlFor="contact-name" required error={nameError}>
        <TextInput
          id="contact-name"
          value={form.name}
          onChange={(e) => {
            set('name', e.target.value)
            setNameError('')
          }}
          data-autofocus
        />
      </Field>
      <div className="form-row">
        <Field label="Email" htmlFor="contact-email">
          <TextInput
            id="contact-email"
            type="email"
            value={form.email}
            onChange={(e) => set('email', e.target.value)}
          />
        </Field>
        <Field label="Phone" htmlFor="contact-phone">
          <TextInput
            id="contact-phone"
            value={form.phone}
            onChange={(e) => set('phone', e.target.value)}
          />
        </Field>
      </div>
      <Field label="Job title" htmlFor="contact-job">
        <TextInput
          id="contact-job"
          value={form.job_title}
          onChange={(e) => set('job_title', e.target.value)}
        />
      </Field>
      <div className="form-row">
        <Field label="Organization" htmlFor="contact-org">
          <OrganizationPicker
            value={form.organization_id}
            onChange={(id) => set('organization_id', id)}
          />
        </Field>
        <Field label="Status" htmlFor="contact-status">
          <SelectField
            id="contact-status"
            value={form.status}
            onChange={(value) => set('status', value as Status)}
            options={Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label }))}
          />
        </Field>
      </div>
      {save.error && <p className="error-banner">{save.error.message}</p>}
      <div className="dialog-actions">
        <button type="button" className="btn ghost" onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className="btn primary" disabled={save.isPending}>
          {contact ? 'Save changes' : 'Add contact'}
        </button>
      </div>
    </form>
  )
}

/** An optional, searchable choice of organization. */
function OrganizationPicker({
  value,
  onChange,
}: {
  value: number | null
  onChange: (id: number | null) => void
}) {
  const organizations = useOrganizations()
  const options = (organizations.data ?? []).map((o) => ({
    id: o.id,
    label: o.name,
    hint: o.industry,
  }))
  return (
    <EntityPicker
      id="contact-org"
      value={value}
      onChange={onChange}
      groups={[{ heading: 'Organizations', options }]}
      placeholder="No organization"
      searchPlaceholder="Search organizations"
      clearable
    />
  )
}
