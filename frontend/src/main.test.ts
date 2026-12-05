import { screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'

test('mounts the app into #root', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise(() => {})),
  )
  const root = document.createElement('div')
  root.id = 'root'
  document.body.append(root)

  await import('./main')

  expect(await screen.findByRole('navigation', { name: 'Sections' })).toBeInTheDocument()
  expect(root).toContainElement(screen.getByRole('heading', { level: 1, name: /Dashboard/ }))
})
