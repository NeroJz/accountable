import { format, parseISO } from 'date-fns'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { DealForm } from '../deals/DealForm'
import { useDashboard } from './api'
import './dashboard.css'
import { HeadlineBand } from './HeadlineBand'
import { PipelineDonut } from './PipelineDonut'
import { RevenueChart } from './RevenueChart'
import { SalesFunnel } from './SalesFunnel'
import { TodayColumn } from './TodayColumn'
import { WonLostChart } from './WonLostChart'

export function DashboardPage() {
  const { data, error } = useDashboard()
  const [adding, setAdding] = useState(false)

  return (
    <div className="dashboard">
      <main className="main">
        <div className="page-head">
          <h1>
            Dashboard <em>Your sales, at a glance.</em>
          </h1>
          <div className="actions">
            {data && (
              <span className="muted">{format(parseISO(data.today), 'EEEE d MMM yyyy')}</span>
            )}
            <button type="button" className="btn primary" onClick={() => setAdding(true)}>
              <Plus size={16} /> Add deal
            </button>
          </div>
        </div>
        {error && <p className="error-banner">{error.message}</p>}
        {data && (
          <>
            <HeadlineBand data={data} />
            <div className="grid g-3-2">
              <RevenueChart data={data} />
              <PipelineDonut data={data} />
            </div>
            <div className="grid g-2-3">
              <WonLostChart data={data} />
              <SalesFunnel data={data} />
            </div>
          </>
        )}
      </main>
      {data && <TodayColumn data={data} />}
      <DealForm open={adding} onOpenChange={setAdding} />
    </div>
  )
}
