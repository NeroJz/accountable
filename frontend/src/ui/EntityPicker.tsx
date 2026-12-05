import { Command } from 'cmdk'
import { Check, ChevronDown, X } from 'lucide-react'
import { Popover } from 'radix-ui'
import { useState } from 'react'

export type PickerOption = { id: number; label: string; hint?: string | null }
export type PickerGroup = { heading: string; options: PickerOption[] }

type Props = {
  id: string
  value: number | null
  onChange: (id: number | null) => void
  groups: PickerGroup[]
  placeholder: string
  searchPlaceholder: string
  clearable?: boolean
}

/** A searchable dropdown for choosing a linked record. */
export function EntityPicker({
  id,
  value,
  onChange,
  groups,
  placeholder,
  searchPlaceholder,
  clearable,
}: Props) {
  const [open, setOpen] = useState(false)
  const selected = groups.flatMap((g) => g.options).find((o) => o.id === value)

  const choose = (next: number | null) => {
    onChange(next)
    setOpen(false)
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <div className="picker">
        <Popover.Trigger
          id={id}
          className="input select-trigger"
          role="combobox"
          aria-expanded={open}
        >
          <span className={selected ? '' : 'muted'}>{selected?.label ?? placeholder}</span>
          <ChevronDown size={16} />
        </Popover.Trigger>
        {clearable && selected && (
          <button
            type="button"
            className="icon-btn picker-clear"
            aria-label="Clear"
            onClick={() => onChange(null)}
          >
            <X size={14} />
          </button>
        )}
      </div>
      <Popover.Portal>
        <Popover.Content className="menu picker-menu" align="start" sideOffset={4}>
          <Command label={searchPlaceholder}>
            <Command.Input className="picker-search" placeholder={searchPlaceholder} />
            <Command.List className="picker-list">
              <Command.Empty className="muted picker-empty">No matches</Command.Empty>
              {groups
                .filter((group) => group.options.length)
                .map((group) => (
                  <Command.Group key={group.heading} heading={group.heading}>
                    {group.options.map((option) => (
                      <Command.Item
                        key={option.id}
                        value={`${option.id}`}
                        keywords={[option.label, option.hint ?? '']}
                        onSelect={() => choose(option.id)}
                        className="menu-item"
                      >
                        <span>
                          {option.label}
                          {option.hint && <small className="muted"> · {option.hint}</small>}
                        </span>
                        {option.id === value && <Check size={14} />}
                      </Command.Item>
                    ))}
                  </Command.Group>
                ))}
            </Command.List>
          </Command>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
