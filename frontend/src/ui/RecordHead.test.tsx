import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { RecordHead } from './RecordHead'

test('shows the name, tags and facts, with unset facts marked', () => {
  render(
    <RecordHead
      title="Northwind Traders"
      tags={<span>Customer</span>}
      facts={[
        { label: 'Industry', value: 'Retail' },
        { label: 'Website', value: null },
      ]}
      createdBy="jane.doe@example.com"
      onEdit={vi.fn()}
      onDelete={vi.fn()}
    />,
  )
  expect(screen.getByRole('heading', { level: 1, name: 'Northwind Traders' })).toBeInTheDocument()
  expect(screen.getByText('Customer')).toBeInTheDocument()
  const text = (role: string) => screen.getAllByRole(role).map((el) => el.textContent)
  expect(text('term')).toEqual(['Industry', 'Website', 'Added by'])
  expect(text('definition')).toEqual(['Retail', 'Not set', 'jane.doe@example.com'])
})

test('Edit and Delete call back', async () => {
  const onEdit = vi.fn()
  const onDelete = vi.fn()
  render(
    <RecordHead title="Ann" facts={[]} createdBy="a@b.c" onEdit={onEdit} onDelete={onDelete} />,
  )
  await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
  expect(onEdit).toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
  expect(onDelete).toHaveBeenCalled()
})
