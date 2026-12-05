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
  new: { fill: '#118AB2', ink: '#FFFFFF' },
  qualified: { fill: '#FFC145', ink: '#073B4C' },
  proposal: { fill: '#F78C6B', ink: '#073B4C' },
  negotiation: { fill: '#0B6E8F', ink: '#FFFFFF' },
  won: { fill: '#06D6A0', ink: '#073B4C' },
  lost: { fill: '#9CB1B7', ink: '#073B4C' },
}

export function isOpen(stage: Stage): boolean {
  return OPEN_STAGES.includes(stage)
}
