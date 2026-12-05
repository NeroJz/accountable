import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import { LinkList } from './LinkList'

function renderList(items: Parameters<typeof LinkList>[0]['items']) {
  render(
    <MemoryRouter>
      <LinkList title="Deals" items={items} emptyText="No deals yet" />
    </MemoryRouter>,
  )
}

test('lists linked records with a count', () => {
  renderList([
    { key: 1, to: '/deals/1', title: 'Renewal', meta: 'Proposal', aside: '$48,000' },
    { key: 2, to: '/deals/2', title: 'Expansion' },
  ])
  expect(screen.getByRole('heading', { name: 'Deals' })).toBeInTheDocument()
  expect(screen.getByText('2')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Renewal.*Proposal.*\$48,000/ })).toHaveAttribute(
    'href',
    '/deals/1',
  )
  expect(screen.getByRole('link', { name: 'Expansion' })).toHaveAttribute('href', '/deals/2')
  expect(screen.queryByText('No deals yet')).not.toBeInTheDocument()
})

test('says so when there are none', () => {
  renderList([])
  expect(screen.getByText('No deals yet')).toBeInTheDocument()
  expect(screen.queryByRole('link')).not.toBeInTheDocument()
})
