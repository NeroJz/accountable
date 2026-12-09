/** The capitals of the first two parts of the name before the @, split at . _ - and + (U9). */
export function initials(email: string): string {
  const parts = email
    .split('@')[0]
    .split(/[._+-]+/)
    .filter(Boolean)
  return parts
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}
