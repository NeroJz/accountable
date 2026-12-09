import { expect, test } from 'vitest'
import { initials } from './initials'

test.each([
  ['jane.doe@example.com', 'JD'],
  ['sam@example.com', 'S'],
  ['mary_ann@example.com', 'MA'],
  ['ben-lee@example.com', 'BL'],
  ['kim+work@example.com', 'KW'],
  ['a.b.c@example.com', 'AB'],
  ['.lead..dots.@example.com', 'LD'],
  ['Jane.Doe@example.com', 'JD'],
])('%s is %s', (email, expected) => {
  expect(initials(email)).toBe(expected)
})
