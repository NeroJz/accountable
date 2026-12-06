import { render, screen } from '@testing-library/react'
import { Columns3, LayoutGrid } from 'lucide-react'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import { IconRail } from './IconRail'

const items = [
  { to: '/', label: 'Home', icon: LayoutGrid },
  { to: '/pipeline', label: 'Pipeline', icon: Columns3 },
]

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <IconRail items={items} />
    </MemoryRouter>,
  )
}

test('links each section and marks the current one', () => {
  renderAt('/pipeline')
  expect(screen.getByRole('link', { name: 'Pipeline' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current')
})

test('Home is current only on the home page itself', () => {
  renderAt('/')
  expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('link', { name: 'Pipeline' })).toHaveAttribute('href', '/pipeline')
})

test('the mode toggle sits after the section nav and is not a link', () => {
  renderAt('/')
  const toggle = screen.getByRole('button', { name: 'Dark mode' })
  const nav = screen.getByRole('navigation', { name: 'Sections' })
  expect(nav.compareDocumentPosition(toggle) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  expect(nav).not.toContainElement(toggle)
  expect(toggle).not.toHaveAttribute('aria-current')
})
