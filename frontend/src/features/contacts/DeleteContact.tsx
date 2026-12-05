import { plural } from '../../lib/plural'
import { ConfirmDelete } from '../../ui/ConfirmDelete'
import { useContactImpact, useDeleteContact, type Contact } from './api'

type Props = { contact: Contact | null; onClose: () => void; onDeleted?: () => void }

/** Confirm and delete a contact, saying what happens to their deals and activities (T5, R8). */
export function DeleteContact({ contact, onClose, onDeleted }: Props) {
  const impact = useContactImpact(contact?.id ?? null)
  const remove = useDeleteContact()
  if (!contact) return null

  let consequences: string | null = null
  if (impact.data) {
    const { deals, activities } = impact.data
    const parts = []
    if (deals)
      parts.push(
        `${contact.name} is the main contact on ${plural(deals, 'deal')}. They'll be kept, without a main contact.`,
      )
    if (activities)
      parts.push(
        `${plural(activities, 'activity', 'activities')} linked only to ${contact.name} will be deleted.`,
      )
    consequences = parts.length
      ? parts.join(' ')
      : `${contact.name} has no deals or activities of their own.`
  }

  return (
    <ConfirmDelete
      open
      onOpenChange={(open) => !open && onClose()}
      name={contact.name}
      consequences={consequences}
      pending={remove.isPending}
      error={remove.error?.message}
      onConfirm={() =>
        remove.mutate(contact.id, {
          onSuccess: () => {
            onClose()
            onDeleted?.()
          },
        })
      }
    />
  )
}
