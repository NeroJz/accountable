import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import { SearchBox } from './SearchBox'

afterEach(() => vi.unstubAllGlobals())

let data: Record<string, unknown[]>

function stubApi() {
  const mock = vi.fn((url: string) =>
    Promise.resolve({
      ok: true,
      status: 200,
      json: () => Promise.resolve(data[url.split('?')[0]] ?? []),
    }),
  )
  vi.stubGlobal('fetch', mock)
  return mock
}

function setData() {
  data = {
    '/api/organizations': [{ id: 1, name: 'Northwind Traders' }],
    '/api/contacts': [{ id: 3, name: 'Ann North', organization_name: 'Northwind Traders' }],
    '/api/deals': [{ id: 5, name: 'Fleet rollout', organization_name: 'Northwind Traders' }],
  }
}

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>
}

function renderBox() {
  setData()
  const mock = stubApi()
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <SearchBox />
        <Where />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return { client, mock }
}

const box = () => screen.getByRole('combobox')

test('loads nothing until the box is first used (S5)', async () => {
  const { mock } = renderBox()
  expect(mock).not.toHaveBeenCalled()
  await userEvent.click(box())
  await userEvent.type(box(), 'n')
  expect(await screen.findByText('Northwind Traders', { selector: 'span' })).toBeInTheDocument()
  expect(mock).toHaveBeenCalledTimes(3)
})

test('shows grouped results as you type, with the organization of contacts and deals (S3)', async () => {
  renderBox()
  await userEvent.type(box(), 'NORTH')
  expect(await screen.findByText('Ann North')).toBeInTheDocument()
  expect(screen.getAllByText('Organizations')).toHaveLength(1)
  expect(screen.getByText('Contacts')).toBeInTheDocument()
  expect(screen.queryByText('Deals')).not.toBeInTheDocument()
  expect(screen.getAllByText('Northwind Traders').length).toBeGreaterThan(1)
})

test('says "No matches" when nothing matches', async () => {
  renderBox()
  await userEvent.type(box(), 'zzz')
  expect(await screen.findByText('No matches')).toBeInTheDocument()
})

test('shows no results for blank text', async () => {
  renderBox()
  await userEvent.type(box(), '   ')
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
})

test('choosing a result opens its page, clears and closes (S4)', async () => {
  renderBox()
  await userEvent.type(box(), 'fleet')
  await userEvent.click(await screen.findByText('Fleet rollout'))
  expect(screen.getByTestId('where')).toHaveTextContent('/deals/5')
  expect(box()).toHaveValue('')
  expect(screen.queryByText('Fleet rollout')).not.toBeInTheDocument()
})

test('arrow keys move through the results and Enter chooses (S4)', async () => {
  renderBox()
  await userEvent.type(box(), 'north')
  await screen.findByText('Ann North')
  await userEvent.keyboard('{ArrowDown}{Enter}')
  expect(screen.getByTestId('where')).toHaveTextContent('/contacts/3')
})

test('Enter chooses the first result when nothing was moved to', async () => {
  renderBox()
  await userEvent.type(box(), 'north')
  await screen.findByText('Ann North')
  await userEvent.keyboard('{Enter}')
  expect(screen.getByTestId('where')).toHaveTextContent('/organizations/1')
})

test('Escape closes the results and typing opens them again (S4)', async () => {
  renderBox()
  await userEvent.type(box(), 'north')
  await screen.findByText('Ann North')
  await userEvent.keyboard('{Escape}')
  expect(screen.queryByText('Ann North')).not.toBeInTheDocument()
  await userEvent.type(box(), 'w')
  expect(await screen.findByText('Northwind Traders', { selector: 'span' })).toBeInTheDocument()
})

test('leaving the box closes the results', async () => {
  renderBox()
  await userEvent.type(box(), 'north')
  await screen.findByText('Ann North')
  await userEvent.tab()
  expect(screen.queryByText('Ann North')).not.toBeInTheDocument()
})

test('a record added, renamed or deleted shows up in the results (S5)', async () => {
  const { client } = renderBox()
  await userEvent.type(box(), 'north')
  await screen.findByText('Ann North')

  data['/api/contacts'] = [{ id: 3, name: 'Ann Southgate', organization_name: null }]
  data['/api/organizations'] = [
    { id: 1, name: 'Northwind Traders' },
    { id: 9, name: 'North Star Ltd' },
  ]
  await act(() => client.invalidateQueries())
  expect(await screen.findByText('North Star Ltd')).toBeInTheDocument()
  expect(screen.queryByText('Ann North')).not.toBeInTheDocument()

  data['/api/organizations'] = [{ id: 9, name: 'North Star Ltd' }]
  await act(() => client.invalidateQueries())
  await waitFor(() => expect(screen.queryByText('Northwind Traders')).not.toBeInTheDocument())
})
