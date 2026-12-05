import { STAGE_COLOR, STAGE_LABEL, type Stage } from './stages'

/** A stage as a pill tag in its colour. */
export function StageBadge({ stage }: { stage: Stage }) {
  const { fill, ink } = STAGE_COLOR[stage]
  return (
    <span className="tag" style={{ background: fill, color: ink }}>
      {STAGE_LABEL[stage]}
    </span>
  )
}
