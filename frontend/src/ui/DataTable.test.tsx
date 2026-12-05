import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { expect, test, vi } from 'vitest'
import { DataTable, type Column } from './DataTable'
import { SearchBox } from './SearchBox'

type Row = { id: number; name: string; industry: string; value: number }

const rows: Row[] = [
  { id: 1, name: 'Northwind Traders', industry: 'Retail', value: 3000 },
  { id: 2, name: 'atlas Freight', industry: 'Logistics', value: 12000 },
  { id: 3, name: 'Brightline Software', industry: 'Software', value: 500 },
]

const columns: Column<Row>[] = [
  { id: 'name', header: 'Name', value: (r) => r.name },
  { id: 'industry', header: 'Industry', value: (r) => r.industry },
  { id: 'value', header: 'Value', value: (r) => r.value, align: 'right' },
]

function Harness({
  onOpen = vi.fn(),
  sorted = false,
}: {
  onOpen?: (row: Row) => void
  sorted?: boolean
}) {
  const [search, setSearch] = useState('')
  return (
    <>
      <SearchBox value={search} onChange={setSearch} placeholder="Search organizations" />
      <DataTable
        rows={rows}
        columns={columns}
        search={search}
        onClearSearch={() => setSearch('')}
        rowLabel={(r) => r.name}
        onOpen={onOpen}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        emptyText="Nothing yet"
        initialSort={sorted ? [{ id: 'name', desc: false }] : undefined}
      />
    </>
  )
}

const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent)

test('search filters rows as you type, any text column, case ignored', async () => {
  render(<Harness />)
  await userEvent.type(screen.getByLabelText('Search organizations'), 'LOGIST')
  expect(names()).toEqual(['atlas Freight'])
  await userEvent.clear(screen.getByLabelText('Search organizations'))
  await userEvent.type(screen.getByLabelText('Search organizations'), 'soft')
  expect(names()).toEqual(['Brightline Software'])
})

test('clicking a heading sorts, a second click reverses, with an arrow', async () => {
  render(<Harness />)
  const nameHeading = screen.getByRole('columnheader', { name: 'Name' })
  await userEvent.click(within(nameHeading).getByRole('button'))
  expect(names()).toEqual(['atlas Freight', 'Brightline Software', 'Northwind Traders'])
  expect(nameHeading).toHaveAttribute('aria-sort', 'ascending')
  await userEvent.click(within(nameHeading).getByRole('button'))
  expect(names()).toEqual(['Northwind Traders', 'Brightline Software', 'atlas Freight'])
  expect(nameHeading).toHaveAttribute('aria-sort', 'descending')
})

test('numbers sort as numbers', async () => {
  render(<Harness />)
  await userEvent.click(
    within(screen.getByRole('columnheader', { name: 'Value' })).getByRole('button'),
  )
  const values = screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent)
  expect(values).toEqual(['Brightline Software', 'Northwind Traders', 'atlas Freight'])
})

test('no matches offers a way to clear the search', async () => {
  render(<Harness />)
  await userEvent.type(screen.getByLabelText('Search organizations'), 'zzz')
  expect(screen.getByText(/No matches/)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Clear search' }))
  expect(names()).toHaveLength(3)
})

test('clicking a row opens it, but row actions do not', async () => {
  const onOpen = vi.fn()
  render(<Harness onOpen={onOpen} />)
  await userEvent.click(screen.getByText('atlas Freight'))
  expect(onOpen).toHaveBeenCalledWith(rows[1])
  await userEvent.click(screen.getByRole('button', { name: 'Edit Northwind Traders' }))
  expect(onOpen).toHaveBeenCalledTimes(1)
})

test('a table that starts sorted reverses on the first click', async () => {
  render(<Harness sorted />)
  expect(names()).toEqual(['atlas Freight', 'Brightline Software', 'Northwind Traders'])
  await userEvent.click(
    within(screen.getByRole('columnheader', { name: 'Name' })).getByRole('button'),
  )
  expect(names()).toEqual(['Northwind Traders', 'Brightline Software', 'atlas Freight'])
})

test('row actions edit and delete that row', async () => {
  const onEdit = vi.fn()
  const onDelete = vi.fn()
  render(
    <DataTable
      rows={rows}
      columns={columns}
      search=""
      onClearSearch={vi.fn()}
      rowLabel={(r) => r.name}
      onOpen={vi.fn()}
      onEdit={onEdit}
      onDelete={onDelete}
      emptyText="Nothing yet"
    />,
  )
  await userEvent.click(screen.getByRole('button', { name: 'Edit atlas Freight' }))
  expect(onEdit).toHaveBeenCalledWith(rows[1])
  await userEvent.click(screen.getByRole('button', { name: 'Delete Northwind Traders' }))
  expect(onDelete).toHaveBeenCalledWith(rows[0])
})

test('an empty table says so', () => {
  render(
    <DataTable
      rows={[]}
      columns={columns}
      search=""
      onClearSearch={vi.fn()}
      rowLabel={(r) => r.name}
      onOpen={vi.fn()}
      onEdit={vi.fn()}
      onDelete={vi.fn()}
      emptyText="Nothing yet"
    />,
  )
  expect(screen.getByText('Nothing yet')).toBeInTheDocument()
  expect(screen.queryByText(/No matches/)).not.toBeInTheDocument()
})
