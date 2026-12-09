export type Named = { id: number; name: string; organization_name?: string | null }

export type SearchResult = { id: number; name: string; hint: string | null; to: string }
export type SearchGroup = {
  heading: 'Organizations' | 'Contacts' | 'Deals'
  results: SearchResult[]
}

export const MAX_PER_GROUP = 5

function matches(items: Named[], query: string, section: string, withHint: boolean) {
  return items
    .filter((item) => item.name.toLowerCase().includes(query))
    .slice(0, MAX_PER_GROUP)
    .map((item) => ({
      id: item.id,
      name: item.name,
      hint: withHint ? (item.organization_name ?? null) : null,
      to: `/${section}/${item.id}`,
    }))
}

/** Records whose name contains the text, any case, in groups of at most 5; empty groups are left out (S2, S3). */
export function search(
  text: string,
  data: { organizations: Named[]; contacts: Named[]; deals: Named[] },
): SearchGroup[] {
  const query = text.trim().toLowerCase()
  if (!query) return []
  const groups: SearchGroup[] = [
    {
      heading: 'Organizations',
      results: matches(data.organizations, query, 'organizations', false),
    },
    { heading: 'Contacts', results: matches(data.contacts, query, 'contacts', true) },
    { heading: 'Deals', results: matches(data.deals, query, 'deals', true) },
  ]
  return groups.filter((group) => group.results.length > 0)
}
