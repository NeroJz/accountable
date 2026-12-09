import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { teamToday } from '../../lib/format'
import { renderWithApp } from '../../test-utils'
import { DealForm } from './DealForm'
import { ApiFailure, sampleDeal, sentBodies, stubApi } from './testing'

afterEach(() => vi.unstubAllGlobals())

const deal = sampleDeal({
  id: 7,
  name: 'Fleet rollout',
  organization_id: 2,
  organization_name: 'Atlas Freight',
  stage: 'negotiation',
  value: 40000,
  probability: 75,
  close_date: '2026-01-10',
})

const organizations = [
  { id: 2, name: 'Atlas Freight', industry: 'Logistics' },
  { id: 3, name: 'Granite Works', industry: 'Building' },
]
const contacts = [
  { id: 11, name: 'Ann Lee', organization_id: 2, organization_name: 'Atlas Freight' },
  { id: 12, name: 'Bo Chen', organization_id: 3, organization_name: 'Granite Works' },
]

/** Serve organizations and contacts; saving answers with saved. */
function serveForm(saved: unknown = {}) {
  return stubApi((path, method) => {
    if (method !== 'GET') return saved
    if (path === '/organizations') return organizations
    if (path === '/contacts') return contacts
  })
}

async function saved(fetchMock: ReturnType<typeof stubApi>, method: string) {
  await waitFor(() => expect(sentBodies(fetchMock, method)).toHaveLength(1))
  return sentBodies(fetchMock, method)[0]
}

async function choose(field: RegExp | string, option: RegExp | string) {
  await userEvent.click(screen.getByLabelText(field))
  await userEvent.click(await screen.findByRole('option', { name: option }))
}

test('a new deal needs a name, an organization and a value', async () => {
  const fetchMock = serveForm()
  renderWithApp(<DealForm open onOpenChange={vi.fn()} />)
  await userEvent.click(screen.getByRole('button', { name: 'Add deal' }))
  expect(screen.getAllByRole('alert').map((alert) => alert.textContent)).toEqual([
    'Enter a name',
    'Choose an organization',
    'Enter a value of 0 or more',
  ])
  expect(sentBodies(fetchMock, 'POST')).toEqual([])
})

test('a negative value is refused', async () => {
  serveForm()
  renderWithApp(<DealForm open onOpenChange={vi.fn()} />)
  await userEvent.type(screen.getByLabelText(/Value/), '-5')
  await userEvent.click(screen.getByRole('button', { name: 'Add deal' }))
  expect(screen.getByText('Enter a value of 0 or more')).toBeInTheDocument()
})

test('adding a deal sends whole dollars and a probability kept within 0 to 100', async () => {
  const onOpenChange = vi.fn()
  const fetchMock = serveForm()
  renderWithApp(<DealForm open onOpenChange={onOpenChange} stage="proposal" />)
  await userEvent.type(screen.getByLabelText(/Name/), 'Depot fit-out')
  await choose(/^Organization/, /Atlas Freight/)
  await userEvent.type(screen.getByLabelText(/Value/), '1234.6')
  await userEvent.clear(screen.getByLabelText('Probability (%)'))
  await userEvent.type(screen.getByLabelText('Probability (%)'), '150')
  await userEvent.click(screen.getByRole('button', { name: 'Add deal' }))

  const { url, body } = await saved(fetchMock, 'POST')
  expect(url).toBe('/api/deals')
  expect(body).toEqual({
    name: 'Depot fit-out',
    organization_id: 2,
    contact_id: null,
    stage: 'proposal',
    value: 1235,
    probability: 100,
    close_date: null,
  })
  await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
})

test('contacts at the chosen organization are listed first', async () => {
  const fetchMock = serveForm()
  renderWithApp(<DealForm open onOpenChange={vi.fn()} deal={deal} />)
  await userEvent.click(screen.getByLabelText('Main contact'))
  const atOrganization = await screen.findByRole('group', { name: 'At Atlas Freight' })
  expect(within(atOrganization).getByRole('option', { name: /Ann Lee/ })).toBeInTheDocument()
  const others = screen.getByRole('group', { name: 'Other contacts' })
  expect(within(others).getByRole('option', { name: /Bo Chen/ })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('option', { name: /Ann Lee/ }))
  await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  expect((await saved(fetchMock, 'PATCH')).body).toMatchObject({ contact_id: 11 })
})

test('changing the stage applies its probability, and Won sets today as the close date', async () => {
  serveForm()
  renderWithApp(<DealForm open onOpenChange={vi.fn()} stage="qualified" />)
  expect(screen.getByLabelText('Probability (%)')).toHaveValue(25)
  await choose(/^Stage/, 'Won')
  expect(screen.getByLabelText('Probability (%)')).toHaveValue(100)
  expect(screen.getByLabelText('Close date')).toHaveValue(teamToday())
})

test('a probability and close date set by hand stay when the stage changes', async () => {
  serveForm()
  renderWithApp(<DealForm open onOpenChange={vi.fn()} />)
  await userEvent.clear(screen.getByLabelText('Probability (%)'))
  await userEvent.type(screen.getByLabelText('Probability (%)'), '33')
  fireEvent.change(screen.getByLabelText('Close date'), { target: { value: '2027-02-01' } })
  await choose(/^Stage/, 'Lost')
  expect(screen.getByLabelText('Probability (%)')).toHaveValue(33)
  expect(screen.getByLabelText('Close date')).toHaveValue('2027-02-01')
})

test('an edit leaves out the probability and close date the user did not set', async () => {
  const fetchMock = serveForm()
  renderWithApp(<DealForm open onOpenChange={vi.fn()} deal={deal} />)
  expect(screen.getByRole('heading', { name: 'Edit deal' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  const { url, body } = await saved(fetchMock, 'PATCH')
  expect(url).toBe('/api/deals/7')
  expect(body).toMatchObject({ name: 'Fleet rollout', stage: 'negotiation', value: 40000 })
  expect(body).not.toHaveProperty('probability')
  expect(body).not.toHaveProperty('close_date')
})

test('an edit sends a close date set by hand, even one equal to the stored date', async () => {
  const fetchMock = serveForm()
  renderWithApp(<DealForm open onOpenChange={vi.fn()} deal={deal} />)
  const closeDate = screen.getByLabelText('Close date')
  fireEvent.change(closeDate, { target: { value: '2026-12-05' } })
  fireEvent.change(closeDate, { target: { value: '2026-01-10' } })
  await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  expect((await saved(fetchMock, 'PATCH')).body).toMatchObject({ close_date: '2026-01-10' })
})

test('a failed save shows the reason and keeps the form open', async () => {
  serveForm(new ApiFailure('Name already taken'))
  renderWithApp(<DealForm open onOpenChange={vi.fn()} deal={deal} />)
  await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  expect(await screen.findByText('Name already taken')).toBeInTheDocument()
  expect(screen.getByRole('dialog', { name: 'Edit deal' })).toBeInTheDocument()
})

test('Cancel closes the form', async () => {
  const onOpenChange = vi.fn()
  serveForm()
  renderWithApp(<DealForm open onOpenChange={onOpenChange} />)
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(onOpenChange).toHaveBeenCalledWith(false)
})
