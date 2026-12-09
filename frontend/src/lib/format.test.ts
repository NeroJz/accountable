import { expect, test, vi } from 'vitest'
import {
  cardDate,
  dateTime,
  dayMonth,
  longDate,
  money,
  moneyShort,
  percent,
  setTeamTimezone,
  teamNow,
  teamToday,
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

// 23:30 UTC on 5 Dec is 07:30 on 6 Dec in Kuala Lumpur and 15:30 on 5 Dec in Los Angeles.
test('the team date and time use the set zone, not the browser or UTC', () => {
  vi.useFakeTimers({ now: new Date('2026-12-05T23:30:00Z') })
  setTeamTimezone('Asia/Kuala_Lumpur')
  expect(teamToday()).toBe('2026-12-06')
  expect(teamNow()).toBe('2026-12-06T07:30')
  setTeamTimezone('America/Los_Angeles')
  expect(teamToday()).toBe('2026-12-05')
  expect(teamNow()).toBe('2026-12-05T15:30')
  vi.useRealTimers()
})

test('midnight is 00:00, not 24:00', () => {
  vi.useFakeTimers({ now: new Date('2026-12-05T16:00:00Z') })
  setTeamTimezone('Asia/Kuala_Lumpur')
  expect(teamNow()).toBe('2026-12-06T00:00')
  vi.useRealTimers()
})
