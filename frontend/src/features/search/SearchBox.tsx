import { Command } from 'cmdk'
import { Search } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useContacts } from '../contacts/api'
import { useDeals } from '../deals/api'
import { useOrganizations } from '../organizations/api'
import { search } from './matching'
import './search.css'

/** The groups of results. It mounts when the box is first used, so the lists load then (S5). */
function Results({ query, onChoose }: { query: string; onChoose: (to: string) => void }) {
  const organizations = useOrganizations().data ?? []
  const contacts = useContacts().data ?? []
  const deals = useDeals().data ?? []
  const groups = search(query, { organizations, contacts, deals })
  return (
    // Keep focus in the input while the mouse picks a result.
    <Command.List className="topsearch-results" onMouseDown={(e) => e.preventDefault()}>
      {groups.length === 0 && <p className="topsearch-empty muted">No matches</p>}
      {groups.map((group) => (
        <Command.Group key={group.heading} heading={group.heading}>
          {group.results.map((result) => (
            <Command.Item
              key={result.to}
              value={result.to}
              className="topsearch-item"
              onSelect={() => onChoose(result.to)}
            >
              <span>{result.name}</span>
              {result.hint && <small className="muted">{result.hint}</small>}
            </Command.Item>
          ))}
        </Command.Group>
      ))}
    </Command.List>
  )
}

/** The top bar's search box: organizations, contacts and deals by name (S1 to S5). */
export function SearchBox() {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [used, setUsed] = useState(false)
  const navigate = useNavigate()

  const choose = (to: string) => {
    navigate(to)
    setQuery('')
    setOpen(false)
  }

  return (
    <Command
      shouldFilter={false}
      label="Search organizations, contacts and deals"
      className="topsearch"
      onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
    >
      <div className="topsearch-field">
        <Search size={16} aria-hidden />
        <Command.Input
          value={query}
          placeholder="Search organizations, contacts and deals"
          onValueChange={(value) => {
            setQuery(value)
            setOpen(true)
          }}
          onFocus={() => {
            setUsed(true)
            setOpen(true)
          }}
        />
      </div>
      {used && open && query.trim() && (
        <div className="topsearch-dropdown">
          <Results query={query} onChoose={choose} />
        </div>
      )}
    </Command>
  )
}
