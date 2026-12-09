import { useState, type FormEvent } from 'react'
import { teamToday } from '../../lib/format'
import { Dialog } from '../../ui/Dialog'
import { EntityPicker, type PickerGroup } from '../../ui/EntityPicker'
import { Field, SelectField, TextInput } from '../../ui/fields'
import { useContacts, type Contact } from '../contacts/api'
import { useOrganizations, type Organization } from '../organizations/api'
import { useSaveDeal, type Deal, type DealInput } from './api'
import { isOpen, PROBABILITY, STAGE_LABEL, STAGES, type Stage } from './stages'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  deal?: Deal
  /** The stage a new deal starts at, such as the column it was added from. */
  stage?: Stage
}

/** Add or edit a deal (R3). Changing the stage applies its defaults unless set by hand (R4, R5, Concern 7). */
export function DealForm({ open, onOpenChange, deal, stage }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={deal ? 'Edit deal' : 'Add deal'}>
      {open && <FormBody deal={deal} stage={stage ?? 'new'} onDone={() => onOpenChange(false)} />}
    </Dialog>
  )
}

type Errors = Partial<Record<'name' | 'organization' | 'value', string>>
type FormState = Omit<DealInput, 'value' | 'probability' | 'close_date'> & {
  value: string
  probability: string
  close_date: string
}
/** Which of the stage-driven fields the user has set by hand. */
type Touched = { probability: boolean; close_date: boolean }

function initialForm(deal: Deal | undefined, stage: Stage): FormState {
  if (!deal) {
    return {
      name: '',
      organization_id: null,
      contact_id: null,
      stage,
      value: '',
      probability: String(PROBABILITY[stage]),
      close_date: '',
    }
  }
  return {
    name: deal.name,
    organization_id: deal.organization_id,
    contact_id: deal.contact_id,
    stage: deal.stage,
    value: String(deal.value),
    probability: String(deal.probability),
    close_date: deal.close_date ?? '',
  }
}

function validate(form: FormState): Errors {
  const found: Errors = {}
  if (!form.name.trim()) found.name = 'Enter a name'
  if (form.organization_id === null) found.organization = 'Choose an organization'
  if (form.value.trim() === '' || !(Number(form.value) >= 0))
    found.value = 'Enter a value of 0 or more'
  return found
}

function toBody(form: FormState, isEdit: boolean, touched: Touched): Partial<DealInput> {
  const body: Partial<DealInput> = {
    ...form,
    value: Math.round(Number(form.value)),
    probability: Math.min(100, Math.max(0, Math.round(Number(form.probability) || 0))),
    close_date: form.close_date || null,
  }
  // On an edit, only values set by hand are sent, so the backend applies a new stage's defaults to the rest.
  if (isEdit && !touched.probability) delete body.probability
  if (isEdit && !touched.close_date) delete body.close_date
  return body
}

/** Contacts at the chosen organization first, then everyone else. */
function contactGroups(
  contacts: Contact[],
  organizations: Organization[],
  organizationId: number | null,
): PickerGroup[] {
  const orgName = organizations.find((o) => o.id === organizationId)?.name
  const toOption = (c: Contact) => ({ id: c.id, label: c.name, hint: c.organization_name })
  const atOrganization = (c: Contact) =>
    organizationId !== null && c.organization_id === organizationId
  return [
    {
      heading: orgName ? `At ${orgName}` : 'At this organization',
      options: contacts.filter(atOrganization).map(toOption),
    },
    {
      heading: 'Other contacts',
      options: contacts.filter((c) => !atOrganization(c)).map(toOption),
    },
  ]
}

function FormBody({ deal, stage, onDone }: { deal?: Deal; stage: Stage; onDone: () => void }) {
  const [form, setForm] = useState(() => initialForm(deal, stage))
  const [touched, setTouched] = useState<Touched>({ probability: false, close_date: false })
  const [errors, setErrors] = useState<Errors>({})
  const organizations = useOrganizations().data ?? []
  const contacts = useContacts().data ?? []
  const save = useSaveDeal()
  const set = (changes: Partial<FormState>) => setForm((f) => ({ ...f, ...changes }))
  const setByHand = (changes: Partial<FormState>, field: keyof Touched) => {
    set(changes)
    setTouched((t) => ({ ...t, [field]: true }))
  }

  const changeStage = (next: Stage) => {
    const changes: Partial<FormState> = { stage: next }
    if (!touched.probability) changes.probability = String(PROBABILITY[next])
    if (!isOpen(next) && !touched.close_date) changes.close_date = teamToday()
    set(changes)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length) return
    save.mutate({ id: deal?.id, body: toBody(form, !!deal, touched) }, { onSuccess: onDone })
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <Field label="Name" htmlFor="deal-name" required error={errors.name}>
        <TextInput
          id="deal-name"
          value={form.name}
          onChange={(e) => set({ name: e.target.value })}
          data-autofocus
        />
      </Field>
      <div className="form-row">
        <Field label="Organization" htmlFor="deal-org" required error={errors.organization}>
          <EntityPicker
            id="deal-org"
            value={form.organization_id}
            onChange={(id) => set({ organization_id: id })}
            groups={[
              {
                heading: 'Organizations',
                options: organizations.map((o) => ({
                  id: o.id,
                  label: o.name,
                  hint: o.industry,
                })),
              },
            ]}
            placeholder="Choose an organization"
            searchPlaceholder="Search organizations"
          />
        </Field>
        <Field label="Main contact" htmlFor="deal-contact">
          <EntityPicker
            id="deal-contact"
            value={form.contact_id}
            onChange={(id) => set({ contact_id: id })}
            groups={contactGroups(contacts, organizations, form.organization_id)}
            placeholder="No contact"
            searchPlaceholder="Search contacts"
            clearable
          />
        </Field>
      </div>
      <div className="form-row">
        <Field label="Stage" htmlFor="deal-stage" required>
          <SelectField
            id="deal-stage"
            value={form.stage}
            onChange={(v) => changeStage(v as Stage)}
            options={STAGES.map((s) => ({ value: s, label: STAGE_LABEL[s] }))}
          />
        </Field>
        <Field label="Value (USD)" htmlFor="deal-value" required error={errors.value}>
          <TextInput
            id="deal-value"
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            className="input mono"
            value={form.value}
            onChange={(e) => set({ value: e.target.value })}
          />
        </Field>
      </div>
      <div className="form-row">
        <Field label="Probability (%)" htmlFor="deal-probability">
          <TextInput
            id="deal-probability"
            type="number"
            min={0}
            max={100}
            className="input mono"
            value={form.probability}
            onChange={(e) => setByHand({ probability: e.target.value }, 'probability')}
          />
        </Field>
        <Field label="Close date" htmlFor="deal-close">
          <TextInput
            id="deal-close"
            type="date"
            value={form.close_date}
            onChange={(e) => setByHand({ close_date: e.target.value }, 'close_date')}
          />
        </Field>
      </div>
      {save.error && <p className="error-banner">{save.error.message}</p>}
      <div className="dialog-actions">
        <button type="button" className="btn ghost" onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className="btn primary" disabled={save.isPending}>
          {deal ? 'Save changes' : 'Add deal'}
        </button>
      </div>
    </form>
  )
}
