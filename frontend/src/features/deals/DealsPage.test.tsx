import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import { renderWithApp } from '../../test-utils'
import { DealsPage } from './DealsPage'
import { ApiFailure, sampleDeal, stubApi } from './testing'

afterEach(() => vi.unstubAllGlobals())

const portal = sampleDeal({
  id: 1,
  name: 'Patient portal',
  contact_id: 5,
  contact_name: 'Ann Lee',
  close_date: '2026-11-28',
  late: true,
})
const audit = sampleDeal({
  id: 2,
  name: 'Data audit',
  organization_id: null,
  organization_name: null,
  stage: 'won',
  value: 5000,
  probability: 100,
  close_date: null,
})

/** Serve the deals, and the activities a delete would take with it. */
function serveDeals(deals: unknown = [portal, audit], activities = 2) {
  return stubApi((path, method) => {
    if (method === 'DELETE') return undefined
    if (path === '/deals') return deals
    if (path.endsWith('/delete-impact')) return { activities }
  })
}

function renderDeals() {
  renderWithApp(
    <Routes>
      <Route path="/" element={<DealsPage />} />
      <Route path="/deals/:id" element={<p>Deal page</p>} />
    </Routes>,
  )
}

const row = (name: string) => screen.getByRole('row', { name: new RegExp(name) })

test('each deal is a row with its organization, stage, value, probability and close date', async () => {
  serveDeals()
  renderDeals()
  const portalRow = within(await screen.findByRole('row', { name: /Patient portal/ }))
  for (const text of ['Meridian Health', 'Ann Lee', 'Proposal', '$40,000', '50%', '28 Nov 2026']) {
    expect(portalRow.getByText(text)).toBeInTheDocument()
  }
  expect(portalRow.getByText('Late')).toBeInTheDocument()
  expect(within(row('Data audit')).getByText('No organization')).toBeInTheDocument()
  expect(within(row('Data audit')).getByText('Won')).toBeInTheDocument()
})

test('search narrows the rows', async () => {
  serveDeals()
  renderDeals()
  await screen.findByText('Patient portal')
  await userEvent.type(screen.getByLabelText('Search deals'), 'audit')
  expect(screen.queryByText('Patient portal')).not.toBeInTheDocument()
  expect(screen.getByText('Data audit')).toBeInTheDocument()
})

test('a row opens its deal', async () => {
  serveDeals()
  renderDeals()
  await userEvent.click(await screen.findByText('Patient portal'))
  expect(screen.getByText('Deal page')).toBeInTheDocument()
})

test('Add deal and Edit open the deal form', async () => {
  serveDeals()
  renderDeals()
  await userEvent.click(screen.getByRole('button', { name: 'Add deal' }))
  expect(screen.getByRole('dialog', { name: 'Add deal' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))

  await userEvent.click(await screen.findByRole('button', { name: 'Edit Patient portal' }))
  const dialog = screen.getByRole('dialog', { name: 'Edit deal' })
  expect(within(dialog).getByLabelText(/^Name/)).toHaveValue('Patient portal')
})

test('delete says which activities go with the deal, then deletes it', async () => {
  const fetchMock = serveDeals()
  renderDeals()
  await userEvent.click(await screen.findByRole('button', { name: 'Delete Patient portal' }))
  const dialog = screen.getByRole('dialog', { name: 'Delete Patient portal?' })
  expect(
    await within(dialog).findByText(
      '2 activities linked only to Patient portal will be deleted. Its contact and organization are kept.',
    ),
  ).toBeInTheDocument()
  await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/deals/1',
    expect.objectContaining({ method: 'DELETE' }),
  )
})

test('a deal with no activities of its own says everything else is kept', async () => {
  serveDeals([portal], 0)
  renderDeals()
  await userEvent.click(await screen.findByRole('button', { name: 'Delete Patient portal' }))
  expect(
    await screen.findByText('Its contact, organization and any shared activities are kept.'),
  ).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

test('with no deals, the table says how to add one', async () => {
  serveDeals([])
  renderDeals()
  expect(await screen.findByText(/No deals yet/)).toBeInTheDocument()
})

test('deals that fail to load say why', async () => {
  stubApi(() => new ApiFailure('Database unavailable'))
  renderDeals()
  expect(await screen.findByText('Database unavailable')).toBeInTheDocument()
})
