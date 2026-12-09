import { expect, test } from 'vitest'
import type { Deal } from '../deals/api'
import { PROBABILITY, type Stage } from '../deals/stages'
import { boardTotals, buildBoard, columnTotals, dropTarget, moveCard, openShares } from './board'

const TODAY = '2026-12-05'

function deal(
  id: number,
  stage: Stage,
  position: number,
  value = 1000,
  close_date: string | null = '2027-01-10',
): Deal {
  const probability = PROBABILITY[stage]
  return {
    id,
    name: `Deal ${id}`,
    organization_id: 1,
    organization_name: 'Acme',
    contact_id: null,
    contact_name: null,
    stage,
    value,
    probability,
    close_date,
    position,
    furthest_stage: 'new',
    created_at: '2026-11-01T09:00:00',
    created_by: 'jane.doe@example.com',
    expected_revenue: (value * probability) / 100,
    late: false,
  }
}

const board = () =>
  buildBoard([
    deal(3, 'new', 2),
    deal(1, 'new', 0),
    deal(2, 'new', 1),
    deal(4, 'new', 3),
    deal(5, 'proposal', 0, 4000),
    deal(6, 'proposal', 1, 6000),
    deal(7, 'won', 0, 9000, '2026-11-20'),
    deal(8, 'won', 1, 5000, '2025-11-30'),
  ])

const ids = (deals: Deal[]) => deals.map((d) => d.id)

test('columns are in position order', () => {
  expect(ids(board().new)).toEqual([1, 2, 3, 4])
})

test('move down and up within a column', () => {
  expect(ids(moveCard(board(), 1, 'new', 2, TODAY).new)).toEqual([2, 3, 1, 4])
  expect(ids(moveCard(board(), 4, 'new', 0, TODAY).new)).toEqual([4, 1, 2, 3])
  const moved = moveCard(board(), 4, 'new', 0, TODAY).new
  expect(moved.map((d) => d.position)).toEqual([0, 1, 2, 3])
  expect(moved[0].probability).toBe(10)
})

test('move across columns sets stage and probability and renumbers both', () => {
  const next = moveCard(board(), 2, 'proposal', 1, TODAY)
  expect(ids(next.new)).toEqual([1, 3, 4])
  expect(next.new.map((d) => d.position)).toEqual([0, 1, 2])
  expect(ids(next.proposal)).toEqual([5, 2, 6])
  expect(next.proposal[1]).toMatchObject({
    stage: 'proposal',
    probability: 50,
    expected_revenue: 500,
    position: 1,
  })
})

test('moving to Won sets today as the close date; an index past the end goes last', () => {
  const next = moveCard(board(), 5, 'won', 99, TODAY)
  expect(ids(next.won)).toEqual([7, 8, 5])
  expect(next.won[2]).toMatchObject({ probability: 100, close_date: TODAY, late: false })
})

test('moving back to an open stage keeps the date and can make the deal late', () => {
  const next = moveCard(board(), 8, 'negotiation', 0, TODAY)
  expect(next.negotiation[0]).toMatchObject({
    close_date: '2025-11-30',
    probability: 75,
    late: true,
  })
})

test('column and board totals after a move', () => {
  const before = board()
  expect(boardTotals(before)).toEqual({ count: 6, value: 14000, expected: 400 + 2000 + 3000 })
  const next = moveCard(before, 5, 'new', 0, TODAY)
  expect(columnTotals(next, 'new', TODAY)).toEqual({ count: 5, value: 8000, expected: 800 })
  expect(columnTotals(next, 'proposal', TODAY)).toEqual({ count: 1, value: 6000, expected: 3000 })
  expect(boardTotals(next)).toEqual({ count: 6, value: 14000, expected: 800 + 3000 })
  const won = moveCard(before, 6, 'won', 0, TODAY)
  expect(boardTotals(won)).toEqual({ count: 5, value: 8000, expected: 400 + 2000 })
})

test('won column counts deals and value from the last 12 months only', () => {
  expect(columnTotals(board(), 'won', TODAY)).toEqual({ count: 1, value: 9000, expected: 9000 })
})

test('open shares', () => {
  const shares = openShares(board())
  expect(shares.map((s) => s.stage)).toEqual(['new', 'qualified', 'proposal', 'negotiation'])
  expect(shares[2].share).toBeCloseTo(10000 / 14000)
})

test('rollback: the previous board is left untouched by a move', () => {
  const before = board()
  const snapshot = JSON.parse(JSON.stringify(before))
  moveCard(before, 2, 'won', 0, TODAY)
  expect(before).toEqual(snapshot)
})

test('a card dragged over a column goes to its end; over a card, to that card’s place', () => {
  expect(dropTarget(board(), 'proposal')).toEqual({ stage: 'proposal', index: 2 })
  expect(dropTarget(board(), 'qualified')).toEqual({ stage: 'qualified', index: 0 })
  expect(dropTarget(board(), 6)).toEqual({ stage: 'proposal', index: 1 })
})
