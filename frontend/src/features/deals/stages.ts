export const STAGES = ['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost'] as const
export type Stage = (typeof STAGES)[number]

export const OPEN_STAGES: Stage[] = ['new', 'qualified', 'proposal', 'negotiation']

/** Default probability of close for each stage (R4). The same as backend/crm/stages.py. */
export const PROBABILITY: Record<Stage, number> = {
  new: 10,
  qualified: 25,
  proposal: 50,
  negotiation: 75,
  won: 100,
  lost: 0,
}

export const STAGE_LABEL: Record<Stage, string> = {
  new: 'New',
  qualified: 'Qualified',
  proposal: 'Proposal',
  negotiation: 'Negotiation',
  won: 'Won',
  lost: 'Lost',
}

/** Each stage's fill and ink (Concern 3). Raspberry is kept for alerts. */
export const STAGE_COLOR: Record<Stage, { fill: string; ink: string }> = {
  new: { fill: 'var(--stage-new-fill)', ink: 'var(--stage-new-ink)' },
  qualified: { fill: 'var(--stage-qualified-fill)', ink: 'var(--stage-qualified-ink)' },
  proposal: { fill: 'var(--stage-proposal-fill)', ink: 'var(--stage-proposal-ink)' },
  negotiation: { fill: 'var(--stage-negotiation-fill)', ink: 'var(--stage-negotiation-ink)' },
  won: { fill: 'var(--stage-won-fill)', ink: 'var(--stage-won-ink)' },
  lost: { fill: 'var(--stage-lost-fill)', ink: 'var(--stage-lost-ink)' },
}

export function isOpen(stage: Stage): boolean {
  return OPEN_STAGES.includes(stage)
}
