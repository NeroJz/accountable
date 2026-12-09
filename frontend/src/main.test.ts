import { screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'

test('mounts the app into #root', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      url === '/api/me'
        ? Promise.resolve({
            ok: true,
            status: 200,
            json: () => Promise.resolve({ email: 'a@b.c', timezone: 'UTC', today: '2026-12-05' }),
          })
        : new Promise(() => {}),
    ),
  )
  const root = document.createElement('div')
  root.id = 'root'
  document.body.append(root)

  await import('./main')

  expect(await screen.findByRole('navigation', { name: 'Sections' })).toBeInTheDocument()
  expect(root).toContainElement(screen.getByRole('heading', { level: 1, name: /Dashboard/ }))
})
