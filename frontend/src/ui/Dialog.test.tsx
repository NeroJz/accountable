import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { Dialog } from './Dialog'

test('opening focuses the field marked data-autofocus', () => {
  render(
    <Dialog open onOpenChange={vi.fn()} title="New deal">
      <input aria-label="Notes" />
      <input aria-label="Title" data-autofocus />
    </Dialog>,
  )
  expect(screen.getByLabelText('Title')).toHaveFocus()
})

test('without a marked field, focus goes to the first focusable element', () => {
  render(
    <Dialog open onOpenChange={vi.fn()} title="Delete Ann?">
      <input aria-label="Notes" />
    </Dialog>,
  )
  expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
})

test('shows the title and description, and Close asks to close', async () => {
  const onOpenChange = vi.fn()
  render(
    <Dialog
      open
      onOpenChange={onOpenChange}
      title="Delete Ann?"
      description="This cannot be undone."
    >
      <p>Body</p>
    </Dialog>,
  )
  expect(screen.getByRole('dialog', { name: 'Delete Ann?' })).toHaveAccessibleDescription(
    'This cannot be undone.',
  )
  await userEvent.click(screen.getByRole('button', { name: 'Close' }))
  expect(onOpenChange).toHaveBeenCalledWith(false)
})
