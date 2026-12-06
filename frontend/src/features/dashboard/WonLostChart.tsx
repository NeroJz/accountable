import { format, parseISO } from 'date-fns'
import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'
import type { Dashboard } from './api'
import { AXIS_TICK } from './axis'
import { ChartTooltip } from './ChartTooltip'

const WON = 'var(--primary)'
const LOST = 'var(--lost)'

/** Deals won and lost per month over the last 12 months (D3). */
export function WonLostChart({ data }: { data: Dashboard }) {
  const points = data.months.map((m) => ({ ...m, label: format(parseISO(`${m.month}-01`), 'MMM') }))
  return (
    <section className="panel chart-panel">
      <div className="panel-head">
        <div>
          <h2>Deals won and lost</h2>
          <p>Per month, last 12 months</p>
        </div>
        <div className="legend">
          <span>
            <i style={{ background: WON }} />
            Won
          </span>
          <span>
            <i style={{ background: LOST }} />
            Lost
          </span>
        </div>
      </div>
      <BarChart
        responsive
        style={{ width: '100%', height: 250 }}
        data={points}
        barGap={2}
        margin={{ top: 10, right: 4, left: 0, bottom: 0 }}
      >
        <CartesianGrid vertical={false} stroke="var(--line)" />
        <XAxis
          dataKey="label"
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          interval="preserveEnd"
          minTickGap={6}
        />
        <YAxis
          allowDecimals={false}
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          width={28}
        />
        <Tooltip
          cursor={{ fill: 'var(--chart-cursor-fill)', stroke: 'none' }}
          content={({ active, payload }) =>
            active && payload?.length ? (
              <ChartTooltip
                title={format(parseISO(`${payload[0].payload.month}-01`), 'MMMM yyyy')}
                rows={[
                  { label: 'Won', value: payload[0].payload.won, color: WON },
                  { label: 'Lost', value: payload[0].payload.lost, color: LOST },
                ]}
              />
            ) : null
          }
        />
        <Bar
          dataKey="won"
          name="Won"
          fill={WON}
          radius={[4, 4, 0, 0]}
          maxBarSize={12}
          isAnimationActive={false}
        />
        <Bar
          dataKey="lost"
          name="Lost"
          fill={LOST}
          radius={[4, 4, 0, 0]}
          maxBarSize={12}
          isAnimationActive={false}
        />
      </BarChart>
    </section>
  )
}
