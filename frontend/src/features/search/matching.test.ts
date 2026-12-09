import { expect, test } from 'vitest'
import { search } from './matching'

const data = {
  organizations: [
    { id: 1, name: 'Northwind Traders' },
    { id: 2, name: 'Harbor Logistics' },
  ],
  contacts: [
    { id: 3, name: 'Ann North', organization_name: 'Harbor Logistics' },
    { id: 4, name: 'Bo Chen', organization_name: null },
  ],
  deals: [{ id: 5, name: 'Northern rollout', organization_name: 'Northwind Traders' }],
}

test('matches any part of a name, in any case', () => {
  const groups = search('rTH', data)
  expect(groups.map((g) => [g.heading, g.results.map((r) => r.name)])).toEqual([
    ['Organizations', ['Northwind Traders']],
    ['Contacts', ['Ann North']],
    ['Deals', ['Northern rollout']],
  ])
})

test('matches names only, not other fields', () => {
  expect(search('logistics', data).map((g) => g.heading)).toEqual(['Organizations'])
})

test('contacts and deals carry their organization, and results link to their page', () => {
  const [, contacts, deals] = search('north', data)
  expect(contacts.results[0]).toEqual({
    id: 3,
    name: 'Ann North',
    hint: 'Harbor Logistics',
    to: '/contacts/3',
  })
  expect(deals.results[0].to).toBe('/deals/5')
  expect(search('bo', data)[0].results[0].hint).toBeNull()
})

test('leaves out empty groups, and gives nothing for no match or blank text', () => {
  expect(search('chen', data).map((g) => g.heading)).toEqual(['Contacts'])
  expect(search('zzz', data)).toEqual([])
  expect(search('   ', data)).toEqual([])
})

test('shows at most 5 in each group', () => {
  const many = Array.from({ length: 8 }, (_, i) => ({ id: i, name: `Acme ${i}` }))
  const groups = search('acme', { organizations: many, contacts: [], deals: [] })
  expect(groups[0].results.map((r) => r.id)).toEqual([0, 1, 2, 3, 4])
})
