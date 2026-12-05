import { useQuery } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { plural } from '../../lib/plural'
import { ConfirmDelete } from '../../ui/ConfirmDelete'
import { useDeleteDeal, type Deal } from './api'

type Props = { deal: Deal | null; onClose: () => void; onDeleted?: () => void }

/** Confirm and delete a deal, saying which activities go with it (T5, R8). */
export function DeleteDeal({ deal, onClose, onDeleted }: Props) {
  const impact = useQuery({
    queryKey: ['deals', deal?.id, 'impact'],
    queryFn: () => api<{ activities: number }>(`/deals/${deal!.id}/delete-impact`),
    enabled: deal !== null,
    gcTime: 0,
  })
  const remove = useDeleteDeal()
  if (!deal) return null

  const count = impact.data?.activities
  const consequences =
    count === undefined
      ? null
      : count
        ? `${plural(count, 'activity', 'activities')} linked only to ${deal.name} will be deleted. Its contact and organization are kept.`
        : `Its contact, organization and any shared activities are kept.`

  return (
    <ConfirmDelete
      open
      onOpenChange={(open) => !open && onClose()}
      name={deal.name}
      consequences={consequences}
      pending={remove.isPending}
      error={remove.error?.message}
      onConfirm={() =>
        remove.mutate(deal.id, {
          onSuccess: () => {
            onClose()
            onDeleted?.()
          },
        })
      }
    />
  )
}
