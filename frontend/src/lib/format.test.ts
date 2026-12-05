import { expect, test, vi } from 'vitest'
import {
  cardDate,
  dateTime,
  dayMonth,
  longDate,
  money,
  moneyShort,
  percent,
  todayIso,
} from './format'

test('money in whole dollars with the currency sign', () => {
  expect(money(48000)).toBe('$48,000')
  expect(money(0)).toBe('$0')
  expect(money(328100.4)).toBe('$328,100')
})

test('short money for charts', () => {
  expect(moneyShort(48000)).toBe('$48k')
  expect(moneyShort(804000)).toBe('$804k')
  expect(moneyShort(2460000)).toBe('$2.46M')
  expect(moneyShort(1000000)).toBe('$1M')
  expect(moneyShort(3500)).toBe('$3.5k')
  expect(moneyShort(0)).toBe('$0')
})

test('dates and times', () => {
  expect(longDate('2026-12-05')).toBe('5 Dec 2026')
  expect(dateTime('2026-12-05T14:30:00')).toBe('5 Dec 2026, 14:30')
  expect(cardDate('2027-04-08')).toBe("8 Apr '27")
  expect(dayMonth('2026-11-28')).toBe('28 Nov')
})

test('percent of a whole', () => {
  expect(percent(328100, 824000)).toBe('40%')
  expect(percent(5, 0)).toBe('0%')
})

test('today as YYYY-MM-DD in local time', () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 5, 23, 30) })
  expect(todayIso()).toBe('2026-12-05')
  vi.useRealTimers()
})
