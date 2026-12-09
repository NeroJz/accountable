import { Check, LogOut, Monitor, Moon, Sun } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { signOut } from '../../lib/auth'
import { useTheme, type Theme } from '../../lib/theme'
import { initials } from './initials'
import './usermenu.css'

const CHOICES = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
] as const

/** The initials button and its menu: the email, the theme and Sign out (U7, U8, M1). */
export function UserMenu({ email }: { email: string }) {
  const [theme, setTheme] = useTheme()
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="avatar" aria-label="User menu">
        {initials(email)}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="menu user-menu" align="end" sideOffset={8}>
          <DropdownMenu.Label className="user-menu-email muted">{email}</DropdownMenu.Label>
          <DropdownMenu.Separator className="user-menu-line" />
          <DropdownMenu.Label className="user-menu-heading muted">Theme</DropdownMenu.Label>
          <DropdownMenu.RadioGroup value={theme} onValueChange={(v) => setTheme(v as Theme)}>
            {CHOICES.map(({ value, label, icon: Icon }) => (
              <DropdownMenu.RadioItem key={value} value={value} className="menu-item">
                <span className="user-menu-choice">
                  <Icon size={16} /> {label}
                </span>
                <DropdownMenu.ItemIndicator>
                  <Check size={16} />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
          <DropdownMenu.Separator className="user-menu-line" />
          <DropdownMenu.Item className="menu-item" onSelect={() => void signOut()}>
            <span className="user-menu-choice">
              <LogOut size={16} /> Sign out
            </span>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
