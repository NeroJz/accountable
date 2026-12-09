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

test('the rail has no theme button; the theme lives in the user menu', () => {
  renderAt('/')
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
})
