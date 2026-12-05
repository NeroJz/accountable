import { cardDate, dayMonth } from '../../lib/format'
import { Money } from '../../ui/Money'
import type { Deal } from '../deals/api'
import { STAGE_COLOR } from '../deals/stages'
import { ProbabilityRing } from './ProbabilityRing'

/** A deal on the board: name, organization, probability ring, value and close date (P2, R6). */
export function DealCard({ deal, lifted = false }: { deal: Deal; lifted?: boolean }) {
  return (
    <div className={`card${deal.late ? ' late' : ''}${lifted ? ' lifted' : ''}`}>
      <h3>{deal.name}</h3>
      <p className="org">{deal.organization_name ?? 'No organization'}</p>
      <ProbabilityRing probability={deal.probability} color={STAGE_COLOR[deal.stage].fill} />
      <div className="foot">
        <Money value={deal.value} className="val" />
        {deal.close_date && (
          <span className="dt">
            {deal.late ? `Late · ${dayMonth(deal.close_date)}` : cardDate(deal.close_date)}
          </span>
        )}
      </div>
    </div>
  )
}
