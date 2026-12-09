import { Building2, CircleDollarSign, Columns3, LayoutGrid, Users } from 'lucide-react'
import { Outlet, Route, Routes } from 'react-router'
import { useMe } from './features/account/api'
import { UserMenu } from './features/account/UserMenu'
import { SignInPage } from './features/account/SignInPage'
import { ContactPage } from './features/contacts/ContactPage'
import { ContactsPage } from './features/contacts/ContactsPage'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { DealPage } from './features/deals/DealPage'
import { DealsPage } from './features/deals/DealsPage'
import { OrganizationPage } from './features/organizations/OrganizationPage'
import { OrganizationsPage } from './features/organizations/OrganizationsPage'
import { PipelinePage } from './features/pipeline/PipelinePage'
import { SearchBox } from './features/search/SearchBox'
import { useSession } from './lib/auth'
import { IconRail, type RailItem } from './ui/IconRail'
import { TopBar } from './ui/TopBar'

const sections: RailItem[] = [
  { to: '/', label: 'Home', icon: LayoutGrid },
  { to: '/pipeline', label: 'Pipeline', icon: Columns3 },
  { to: '/deals', label: 'Deals', icon: CircleDollarSign },
  { to: '/contacts', label: 'Contacts', icon: Users },
  { to: '/organizations', label: 'Orgs', icon: Building2 },
]

function Layout({ email }: { email: string }) {
  return (
    <div className="app">
      <IconRail items={sections} />
      <div className="app-body">
        <TopBar search={<SearchBox />} menu={<UserMenu email={email} />} />
        <Outlet />
      </div>
    </div>
  )
}

/** Everything behind sign-in. It waits for /me, which also sets the team timezone (G8). */
function SignedIn() {
  const { data: me, error } = useMe()
  if (error) return <p className="error-banner">{error.message}</p>
  if (!me) return null
  return (
    <Routes>
      <Route element={<Layout email={me.email} />}>
        <Route index element={<DashboardPage />} />
        <Route path="pipeline" element={<PipelinePage />} />
        <Route path="deals" element={<DealsPage />} />
        <Route path="deals/:id" element={<DealPage />} />
        <Route path="contacts" element={<ContactsPage />} />
        <Route path="contacts/:id" element={<ContactPage />} />
        <Route path="organizations" element={<OrganizationsPage />} />
        <Route path="organizations/:id" element={<OrganizationPage />} />
      </Route>
    </Routes>
  )
}

/** Signed out, every address shows the sign-in screen; signing in shows the address opened (U1). */
export default function App() {
  const session = useSession()
  if (session === undefined) return null
  return session ? <SignedIn /> : <SignInPage />
}
