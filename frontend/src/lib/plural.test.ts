import { expect, test } from 'vitest'
import { joinAnd, plural } from './plural'

test('a count with its noun, singular only for one', () => {
  expect(plural(1, 'contact')).toBe('1 contact')
  expect(plural(4, 'contact')).toBe('4 contacts')
  expect(plural(0, 'deal')).toBe('0 deals')
  expect(plural(2, 'activity', 'activities')).toBe('2 activities')
})

test('a list joined as plain English', () => {
  expect(joinAnd([])).toBe('')
  expect(joinAnd(['a'])).toBe('a')
  expect(joinAnd(['a', 'b'])).toBe('a and b')
  expect(joinAnd(['a', 'b', 'c'])).toBe('a, b and c')
})
