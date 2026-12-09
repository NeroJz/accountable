import { format, parseISO } from 'date-fns'

const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

/** Money in whole US dollars, such as $48,000. */
export function money(value: number): string {
  return dollars.format(Math.round(value))
}

/** Money for charts and tight spaces, such as $48k or $2.46M. */
export function moneyShort(value: number): string {
  const abs = Math.abs(value)
  if (abs >= 1_000_000) return `$${trim((value / 1_000_000).toFixed(2))}M`
  if (abs >= 10_000) return `$${Math.round(value / 1000)}k`
  if (abs >= 1000) return `$${trim((value / 1000).toFixed(1))}k`
  return `$${Math.round(value)}`
}

function trim(fixed: string): string {
  return fixed.replace(/\.?0+$/, '')
}

/** A date such as 5 Dec 2026, from YYYY-MM-DD or an ISO time. */
export function longDate(value: string): string {
  return format(parseISO(value), 'd MMM yyyy')
}

/** An activity time such as 5 Dec 2026, 14:30. */
export function dateTime(value: string): string {
  return format(parseISO(value), 'd MMM yyyy, HH:mm')
}

/** A card date such as 8 Apr '27. */
export function cardDate(value: string): string {
  return format(parseISO(value), "d MMM ''yy")
}

/** A day and month such as 28 Nov. */
export function dayMonth(value: string): string {
  return format(parseISO(value), 'd MMM')
}

/** A whole percentage such as 40%. */
export function percent(part: number, whole: number): string {
  return whole ? `${Math.round((part / whole) * 100)}%` : '0%'
}

let teamZone = 'UTC'

/** Set the team timezone (G8), from the backend's /me. */
export function setTeamTimezone(zone: string) {
  teamZone = zone
}

/** The team's clock now, as numeric parts. Never the browser's own zone. */
function teamParts() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: teamZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date())
  const get = (type: string) => parts.find((p) => p.type === type)!.value
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    time: `${get('hour')}:${get('minute')}`,
  }
}

/** Today's date in the team timezone, as YYYY-MM-DD. */
export function teamToday(): string {
  return teamParts().date
}

/** The time now in the team timezone, as YYYY-MM-DDTHH:mm. */
export function teamNow(): string {
  const { date, time } = teamParts()
  return `${date}T${time}`
}
