import { format, parseISO, startOfMonth, subMonths } from 'date-fns'
import type { Deal } from '../deals/api'
import { isOpen, OPEN_STAGES, PROBABILITY, STAGES, type Stage } from '../deals/stages'

/** The board: each stage's deals in column order. */
export type Board = Record<Stage, Deal[]>

export type Totals = { count: number; value: number; expected: number }

/** Group deals into columns, each in position order. */
export function buildBoard(deals: Deal[]): Board {
  const board = Object.fromEntries(STAGES.map((stage) => [stage, [] as Deal[]])) as Board
  for (const deal of deals) board[deal.stage].push(deal)
  for (const stage of STAGES) board[stage].sort((a, b) => a.position - b.position || a.id - b.id)
  return board
}

/** Where a card is: its stage and index. */
export function findCard(board: Board, id: number): { stage: Stage; index: number } | null {
  for (const stage of STAGES) {
    const index = board[stage].findIndex((deal) => deal.id === id)
    if (index >= 0) return { stage, index }
  }
  return null
}

export const isStage = (id: unknown): id is Stage => STAGES.includes(id as Stage)

/** Where a card dragged over a column or a card goes: the column's end, or that card's place. */
export function dropTarget(board: Board, overId: string | number) {
  if (isStage(overId)) return { stage: overId, index: board[overId].length }
  return findCard(board, Number(overId))
}

/**
 * A new board with the card moved to index in toStage, as the server will save it.
 * A stage change takes the stage's probability, and today's close date for Won and Lost.
 * The board passed in is left untouched, so it can be put back if saving fails.
 */
export function moveCard(
  board: Board,
  id: number,
  toStage: Stage,
  toIndex: number,
  today: string,
): Board {
  const from = findCard(board, id)
  if (!from) return board
  let deal = board[from.stage][from.index]
  if (toStage !== from.stage) {
    const probability = PROBABILITY[toStage]
    const closeDate = isOpen(toStage) ? deal.close_date : today
    deal = {
      ...deal,
      stage: toStage,
      probability,
      close_date: closeDate,
      expected_revenue: (deal.value * probability) / 100,
      late: isOpen(toStage) && closeDate !== null && closeDate < today,
    }
  }
  const next = { ...board, [from.stage]: board[from.stage].filter((d) => d.id !== id) }
  const target = [...next[toStage]]
  target.splice(Math.min(toIndex, target.length), 0, deal)
  next[toStage] = target.map((d, position) => ({ ...d, position }))
  if (from.stage !== toStage)
    next[from.stage] = next[from.stage].map((d, position) => ({ ...d, position }))
  return next
}

function sum(deals: Deal[]): Totals {
  return {
    count: deals.length,
    value: deals.reduce((total, d) => total + d.value, 0),
    expected: deals.reduce((total, d) => total + d.expected_revenue, 0),
  }
}

/** A column's count, value and expected revenue. Won's figures cover the last 12 months. */
export function columnTotals(board: Board, stage: Stage, today: string): Totals {
  const deals = board[stage]
  if (stage !== 'won') return sum(deals)
  const since = format(startOfMonth(subMonths(parseISO(today), 11)), 'yyyy-MM-dd')
  return sum(deals.filter((d) => d.close_date !== null && d.close_date >= since))
}

/** Open deals, open value and expected revenue across the board (R7). */
export function boardTotals(board: Board): Totals {
  return sum(OPEN_STAGES.flatMap((stage) => board[stage]))
}

/** Each open stage's share of open value, for the share bar. */
export function openShares(board: Board): { stage: Stage; value: number; share: number }[] {
  const total = boardTotals(board).value
  return OPEN_STAGES.map((stage) => {
    const value = sum(board[stage]).value
    return { stage, value, share: total ? value / total : 0 }
  })
}
