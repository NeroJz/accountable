import { joinAnd, plural } from '../../lib/plural'
import { ConfirmDelete } from '../../ui/ConfirmDelete'
import { useDeleteOrganization, useOrganizationImpact, type Organization } from './api'

type Props = { organization: Organization | null; onClose: () => void; onDeleted?: () => void }

/** Confirm and delete an organization, saying what happens to its contacts and deals (T5, R8). */
export function DeleteOrganization({ organization, onClose, onDeleted }: Props) {
  const impact = useOrganizationImpact(organization?.id ?? null)
  const remove = useDeleteOrganization()
  if (!organization) return null

  let consequences: string | null = null
  if (impact.data) {
    const linked = [
      impact.data.contacts && plural(impact.data.contacts, 'contact'),
      impact.data.deals && plural(impact.data.deals, 'deal'),
    ].filter(Boolean) as string[]
    consequences = linked.length
      ? `${organization.name} has ${joinAnd(linked)}. They'll be kept, without an organization.`
      : `${organization.name} has no contacts or deals.`
  }

  return (
    <ConfirmDelete
      open
      onOpenChange={(open) => !open && onClose()}
      name={organization.name}
      consequences={consequences}
      pending={remove.isPending}
      error={remove.error?.message}
      onConfirm={() =>
        remove.mutate(organization.id, {
          onSuccess: () => {
            onClose()
            onDeleted?.()
          },
        })
      }
    />
  )
}
