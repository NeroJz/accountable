import { expect, test } from 'vitest'
import { isOpen, OPEN_STAGES, PROBABILITY, STAGE_COLOR, STAGE_LABEL, STAGES } from './stages'

test('stage order and open stages', () => {
  expect(STAGES).toEqual(['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost'])
  expect(OPEN_STAGES).toEqual(['new', 'qualified', 'proposal', 'negotiation'])
  expect(isOpen('proposal')).toBe(true)
  expect(isOpen('won')).toBe(false)
  expect(isOpen('lost')).toBe(false)
})

test('default probabilities match the backend', () => {
  expect(PROBABILITY).toEqual({
    new: 10,
    qualified: 25,
    proposal: 50,
    negotiation: 75,
    won: 100,
    lost: 0,
  })
})

test('labels and colours, with Raspberry kept for alerts', () => {
  expect(STAGE_LABEL.negotiation).toBe('Negotiation')
  expect(STAGE_COLOR.new.fill).toBe('var(--stage-new-fill)')
  expect(STAGE_COLOR.negotiation.fill).toBe('var(--stage-negotiation-fill)')
  expect(STAGE_COLOR.won.fill).toBe('var(--stage-won-fill)')
  expect(Object.values(STAGE_COLOR).map((c) => c.fill)).not.toContain('var(--alert)')
})
