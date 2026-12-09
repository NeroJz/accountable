import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import { DealPage } from './DealPage'
import { ApiFailure, sampleDeal, stubApi } from './testing'

afterEach(() => vi.unstubAllGlobals())

const portal = {
  ...sampleDeal({
    id: 7,
    name: 'Patient portal',
    contact_id: 5,
    contact_name: 'Ann Lee',
    value: 40000,
    probability: 50,
    expected_revenue: 20000,
    close_date: '2026-11-28',
    late: true,
  }),
  timeline: [],
}

/** Serve the deal at /deals/7, with no activities to take with it on delete. */
function serveDeal(deal: unknown = portal) {
  return stubApi((path, method) => {
    if (method === 'DELETE') return undefined
    if (path === '/deals/7') return deal
    if (path.endsWith('/delete-impact')) return { activities: 0 }
  })
}

function renderDealPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/deals/7']}>
        <Routes>
          <Route path="/deals/:id" element={<DealPage />} />
          <Route path="/deals" element={<p>Deals list</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const fact = (label: string) => screen.getByText(label, { selector: 'dt' }).nextElementSibling

test('the deal page shows the deal’s figures and links', async () => {
  serveDeal()
  renderDealPage()
  expect(
    await screen.findByRole('heading', { name: 'Patient portal', level: 1 }),
  ).toBeInTheDocument()
  expect(screen.getByText('Proposal')).toBeInTheDocument()
  expect(screen.getByText('Late')).toBeInTheDocument()
  expect(screen.getByText('Added by')).toBeInTheDocument()
  expect(screen.getByText('jane.doe@example.com')).toBeInTheDocument()
  expect(fact('Value')).toHaveTextContent('$40,000')
  expect(fact('Probability')).toHaveTextContent('50%')
  expect(fact('Expected revenue')).toHaveTextContent('$20,000')
  expect(fact('Close date')).toHaveTextContent('28 Nov 2026')
  expect(within(fact('Organization') as HTMLElement).getByRole('link')).toHaveAttribute(
    'href',
    '/organizations/2',
  )
  expect(within(fact('Main contact') as HTMLElement).getByRole('link')).toHaveAttribute(
    'href',
    '/contacts/5',
  )
  expect(screen.getByRole('heading', { name: 'Timeline' })).toBeInTheDocument()
})

test('a deal with no organization, contact or close date says so', async () => {
  serveDeal({
    ...portal,
    organization_id: null,
    organization_name: null,
    contact_id: null,
    contact_name: null,
    close_date: null,
    late: false,
  })
  renderDealPage()
  await screen.findByRole('heading', { name: 'Patient portal', level: 1 })
  expect(fact('Organization')).toHaveTextContent('No organization')
  expect(fact('Main contact')).toHaveTextContent('Not set')
  expect(fact('Close date')).toHaveTextContent('Not set')
  expect(screen.getByText('No organization. Edit the deal to choose one.')).toBeInTheDocument()
  expect(screen.getByText('No main contact. Edit the deal to choose one.')).toBeInTheDocument()
})

test('Edit opens the form for this deal', async () => {
  serveDeal()
  renderDealPage()
  await userEvent.click(await screen.findByRole('button', { name: 'Edit' }))
  const dialog = screen.getByRole('dialog', { name: 'Edit deal' })
  expect(within(dialog).getByLabelText(/^Name/)).toHaveValue('Patient portal')
})

test('deleting the deal goes back to the deals list', async () => {
  serveDeal()
  renderDealPage()
  await userEvent.click(await screen.findByRole('button', { name: 'Delete' }))
  const dialog = screen.getByRole('dialog', { name: 'Delete Patient portal?' })
  await within(dialog).findByText(/are kept/)
  await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }))
  expect(await screen.findByText('Deals list')).toBeInTheDocument()
})

test('a deal that fails to load says why', async () => {
  stubApi(() => new ApiFailure('Deal not found'))
  renderDealPage()
  expect(await screen.findByText('Deal not found')).toBeInTheDocument()
})
