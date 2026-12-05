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
  expect(STAGE_COLOR.new.fill).toBe('#118AB2')
  expect(STAGE_COLOR.negotiation.fill).toBe('#0B6E8F')
  expect(STAGE_COLOR.won.fill).toBe('#06D6A0')
  expect(Object.values(STAGE_COLOR).map((c) => c.fill)).not.toContain('#EF476F')
})
