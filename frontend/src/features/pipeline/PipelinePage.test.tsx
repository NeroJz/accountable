import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { teamToday } from '../../lib/format'
import { renderWithApp } from '../../test-utils'
import type { Deal } from '../deals/api'
import { ApiFailure, sampleDeal, sentBodies, stubApi } from '../deals/testing'
import { PipelinePage } from './PipelinePage'

const COLUMN_WIDTH = 300
const CARD_HEIGHT = 100

/**
 * The box a browser would give an element on the board: columns side by side, cards one under
 * another, each column's scroller 1000px tall. The lifted copy of a card starts where the card is.
 */
function layoutBox(element: HTMLElement): DOMRect {
  const slot = document.querySelector<HTMLElement>('.sortable-card.slot')
  if (slot && element.querySelector('.card.lifted')) return layoutBox(slot)
  const columns = [...document.querySelectorAll('section.col')]
  const x = Math.max(0, columns.indexOf(element.closest('section.col')!)) * COLUMN_WIDTH
  const width = COLUMN_WIDTH - 20
  if (element.classList.contains('cards')) return DOMRect.fromRect({ x, y: 0, width, height: 1000 })
  const card = element.closest('.sortable-card')
  if (!card) {
    const cards = element.querySelectorAll('.sortable-card').length
    return DOMRect.fromRect({ x, y: 0, width, height: Math.max(1, cards) * CARD_HEIGHT })
  }
  const y = [...card.parentElement!.children].indexOf(card) * CARD_HEIGHT
  return DOMRect.fromRect({ x, y, width, height: CARD_HEIGHT - 20 })
}

/** jsdom has no layout, and dnd-kit needs boxes to move cards by keyboard. */
function layOutBoard() {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return layoutBox(this as HTMLElement)
  })
}

beforeEach(layOutBoard)
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const portal = sampleDeal({
  id: 1,
  name: 'Patient portal',
  stage: 'qualified',
  value: 10000,
  probability: 25,
  expected_revenue: 2500,
})
const fleet = sampleDeal({
  id: 2,
  name: 'Fleet rollout',
  stage: 'proposal',
  value: 30000,
  probability: 50,
  expected_revenue: 15000,
})
const cloud = sampleDeal({
  id: 3,
  name: 'Cloud migration',
  stage: 'won',
  value: 50000,
  probability: 100,
  close_date: teamToday(),
  expected_revenue: 50000,
})
const audit = sampleDeal({ id: 4, name: 'Data audit', stage: 'lost', value: 5000, probability: 0 })
const board = [portal, fleet, cloud, audit]

/** Serve the board, and after a move is saved, the board as the server then has it. */
function serveBoard(deals: Deal[] = board, saveMove: (body: unknown) => unknown = () => ({})) {
  let current = deals
  return stubApi((path) => {
    if (path === '/deals') return current
    if (path.endsWith('/move')) {
      current = deals.map((d) => (d.id === portal.id ? { ...d, stage: 'proposal' } : d))
      return saveMove(path)
    }
  })
}

function renderBoard() {
  renderWithApp(
    <Routes>
      <Route path="/" element={<PipelinePage />} />
      <Route path="/deals/:id" element={<p>Deal page</p>} />
    </Routes>,
  )
}

const column = (stage: string) => screen.getByRole('region', { name: `${stage} column` })
const figure = (label: string) => screen.getByText(label).nextElementSibling

/** Press keys one at a time, as a person would, letting the board settle after each. */
async function press(...keys: string[]) {
  for (const key of keys) await userEvent.keyboard(`[${key}]`)
}

async function pickUp(name: string) {
  const card = await screen.findByRole('button', { name: new RegExp(`^${name},`) })
  card.focus()
  await press('Space')
}

const announced = (text: string) => screen.findByText(text)

test('each column shows its cards, count and totals, and the page shows open totals', async () => {
  serveBoard()
  renderBoard()
  expect(await within(column('Qualified')).findByText('Patient portal')).toBeInTheDocument()
  expect(within(column('Qualified')).getByLabelText('1 deals')).toBeInTheDocument()
  expect(within(column('Proposal')).getByText('Exp.')).toHaveTextContent('Exp. $15,000')
  expect(within(column('New')).getByLabelText('0 deals')).toBeInTheDocument()
  expect(within(column('Won')).getByText('Last 12 months')).toBeInTheDocument()
  expect(within(column('Lost')).getByText('Not counted')).toBeInTheDocument()
  expect(figure('Open deals')).toHaveTextContent('2')
  expect(figure('Open value')).toHaveTextContent('$40,000')
  expect(figure('Expected revenue')).toHaveTextContent('$17,500')
  expect(screen.getByTitle('Qualified 25%')).toBeInTheDocument()
  expect(screen.getByTitle('Proposal 75%')).toBeInTheDocument()
})

test('a card moves to the next column by keyboard, and the move is saved', async () => {
  const fetchMock = serveBoard()
  renderBoard()
  await pickUp('Patient portal')
  await press('ArrowRight')
  expect(within(column('Proposal')).getByLabelText('2 deals')).toBeInTheDocument()
  expect(figure('Expected revenue')).toHaveTextContent('$20,000')
  await press('Space')
  expect(await announced('Dropped Patient portal.')).toBeInTheDocument()
  await waitFor(() =>
    expect(sentBodies(fetchMock, 'POST')).toEqual([
      { url: '/api/deals/1/move', body: { stage: 'proposal', index: 0 } },
    ]),
  )
  expect(await within(column('Qualified')).findByLabelText('0 deals')).toBeInTheDocument()
  expect(within(column('Proposal')).getByText('Patient portal')).toBeInTheDocument()
})

test('moving into an empty column puts the card there', async () => {
  const fetchMock = serveBoard()
  renderBoard()
  await pickUp('Patient portal')
  await press('ArrowRight', 'ArrowRight')
  expect(within(column('Negotiation')).getByText('Patient portal')).toBeInTheDocument()
  await press('Space')
  await waitFor(() =>
    expect(sentBodies(fetchMock, 'POST')[0].body).toEqual({ stage: 'negotiation', index: 0 }),
  )
})

test('a card moves down its own column by keyboard', async () => {
  const second = sampleDeal({ id: 5, name: 'Lab system', stage: 'qualified', position: 1 })
  const fetchMock = serveBoard([...board, second])
  renderBoard()
  await pickUp('Patient portal')
  await press('ArrowDown', 'Space')
  await waitFor(() =>
    expect(sentBodies(fetchMock, 'POST')[0].body).toEqual({ stage: 'qualified', index: 1 }),
  )
})

test('Escape puts a lifted card back without saving', async () => {
  const fetchMock = serveBoard()
  renderBoard()
  await pickUp('Patient portal')
  await press('ArrowRight', 'Escape')
  expect(await announced('Moving Patient portal was cancelled.')).toBeInTheDocument()
  expect(within(column('Qualified')).getByText('Patient portal')).toBeInTheDocument()
  expect(sentBodies(fetchMock, 'POST')).toEqual([])
})

test('a move that fails to save puts the card back and says so', async () => {
  serveBoard(board, () => new ApiFailure('Database unavailable'))
  renderBoard()
  await pickUp('Patient portal')
  await press('ArrowRight', 'Space')
  expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't save the move")
  expect(within(column('Qualified')).getByText('Patient portal')).toBeInTheDocument()
})

test('a board that fails to load says why', async () => {
  stubApi(() => new ApiFailure('Database unavailable'))
  renderBoard()
  expect(await screen.findByRole('alert')).toHaveTextContent('Database unavailable')
})

test('clicking a card opens the deal', async () => {
  serveBoard()
  renderBoard()
  await userEvent.click(await screen.findByText('Patient portal'))
  expect(screen.getByText('Deal page')).toBeInTheDocument()
})

test('Enter on a card opens the deal', async () => {
  serveBoard()
  renderBoard()
  ;(await screen.findByRole('button', { name: /^Fleet rollout,/ })).focus()
  await press('Enter')
  expect(screen.getByText('Deal page')).toBeInTheDocument()
})

test('Add deal in a column starts the deal at that stage; the page button at New', async () => {
  serveBoard()
  renderBoard()
  await userEvent.click(within(column('Proposal')).getByRole('button', { name: 'Add deal' }))
  const dialog = screen.getByRole('dialog', { name: 'Add deal' })
  expect(within(dialog).getByLabelText('Probability (%)')).toHaveValue(50)
  await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

  const pageHead = screen.getByRole('heading', { name: 'Pipeline' }).parentElement!
  await userEvent.click(within(pageHead).getByRole('button', { name: 'Add deal' }))
  expect(screen.getByLabelText('Probability (%)')).toHaveValue(10)
})

test('a column says how many cards are below its fold', async () => {
  const many = Array.from({ length: 12 }, (_, i) =>
    sampleDeal({ id: 10 + i, name: `Deal ${i}`, stage: 'new', position: i }),
  )
  serveBoard(many)
  renderBoard()
  expect(await within(column('New')).findByText('2 more below')).toBeInTheDocument()
})
