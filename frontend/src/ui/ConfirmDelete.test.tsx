import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { ConfirmDelete } from './ConfirmDelete'

test('names the record and says what happens to linked records', async () => {
  const onConfirm = vi.fn()
  render(
    <ConfirmDelete
      open
      onOpenChange={vi.fn()}
      name="Northwind Traders"
      consequences="Northwind Traders has 4 contacts and 3 deals. They'll be kept, without an organization."
      onConfirm={onConfirm}
    />,
  )
  expect(screen.getByRole('heading', { name: 'Delete Northwind Traders?' })).toBeInTheDocument()
  expect(screen.getByText(/has 4 contacts and 3 deals/)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
  expect(onConfirm).toHaveBeenCalled()
})

test('waits for the counts before allowing delete', () => {
  render(
    <ConfirmDelete
      open
      onOpenChange={vi.fn()}
      name="Ann"
      consequences={null}
      onConfirm={vi.fn()}
    />,
  )
  expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled()
})

test('shows a failed delete, and Cancel closes without deleting', async () => {
  const onOpenChange = vi.fn()
  const onConfirm = vi.fn()
  render(
    <ConfirmDelete
      open
      onOpenChange={onOpenChange}
      name="Ann"
      consequences="Ann has no deals."
      onConfirm={onConfirm}
      error="Could not delete Ann"
    />,
  )
  expect(screen.getByText('Could not delete Ann')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(onOpenChange).toHaveBeenCalledWith(false)
  expect(onConfirm).not.toHaveBeenCalled()
})
