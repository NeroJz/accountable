import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { expect, test, vi } from 'vitest'
import { EntityPicker, type PickerGroup } from './EntityPicker'

const groups: PickerGroup[] = [
  {
    heading: 'Contacts',
    options: [
      { id: 1, label: 'Ann Lee', hint: 'Northwind Traders' },
      { id: 2, label: 'Bo Chen' },
    ],
  },
  { heading: 'Archived', options: [] },
]

function Harness({ initial = null }: { initial?: number | null }) {
  const [value, setValue] = useState<number | null>(initial)
  return (
    <EntityPicker
      id="contact"
      value={value}
      onChange={setValue}
      groups={groups}
      placeholder="Choose a contact"
      searchPlaceholder="Search contacts"
      clearable
    />
  )
}

test('opening puts focus in the search box', async () => {
  render(<Harness />)
  await userEvent.click(screen.getByRole('combobox'))
  expect(screen.getByPlaceholderText('Search contacts')).toHaveFocus()
})

test('search narrows by name or hint, and choosing one shows it', async () => {
  render(<Harness />)
  await userEvent.click(screen.getByRole('combobox'))
  expect(screen.queryByText('Archived')).not.toBeInTheDocument()
  await userEvent.keyboard('northwind')
  expect(screen.getAllByRole('option')).toHaveLength(1)
  await userEvent.click(screen.getByRole('option', { name: /Ann Lee/ }))
  expect(screen.getByRole('combobox')).toHaveTextContent('Ann Lee')
  expect(screen.queryByPlaceholderText('Search contacts')).not.toBeInTheDocument()
})

test('a search with no matches says so', async () => {
  render(<Harness />)
  await userEvent.click(screen.getByRole('combobox'))
  await userEvent.keyboard('zzz')
  expect(screen.getByText('No matches')).toBeInTheDocument()
})

test('a chosen record can be cleared', async () => {
  render(<Harness initial={2} />)
  expect(screen.getByRole('combobox')).toHaveTextContent('Bo Chen')
  await userEvent.click(screen.getByRole('button', { name: 'Clear' }))
  expect(screen.getByRole('combobox')).toHaveTextContent('Choose a contact')
  expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument()
})

test('the current choice is not clearable unless asked', () => {
  render(
    <EntityPicker
      id="org"
      value={1}
      onChange={vi.fn()}
      groups={groups}
      placeholder="Choose"
      searchPlaceholder="Search"
    />,
  )
  expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument()
})
