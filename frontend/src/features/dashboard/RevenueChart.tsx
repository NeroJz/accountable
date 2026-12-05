import { format, parseISO } from 'date-fns'
import { Area, AreaChart, CartesianGrid, ReferenceDot, Tooltip, XAxis, YAxis } from 'recharts'
import { money, moneyShort } from '../../lib/format'
import { Money } from '../../ui/Money'
import type { Dashboard } from './api'
import { AXIS_TICK } from './axis'
import { ChartTooltip } from './ChartTooltip'

const GREEN = '#06D6A0'

/** Revenue won per month over the last 12 months, by close date (D2). */
export function RevenueChart({ data }: { data: Dashboard }) {
  const points = data.months.map((m) => ({ ...m, label: format(parseISO(`${m.month}-01`), 'MMM') }))
  const best = points.reduce((a, b) => (b.revenue > a.revenue ? b : a), points[0])

  return (
    <section className="panel chart-panel">
      <div className="panel-head">
        <div>
          <h2>Revenue won</h2>
          <p>USD per month, last 12 months</p>
        </div>
        <Money value={data.revenue_12_months} className="panel-figure" />
      </div>
      <AreaChart
        responsive
        style={{ width: '100%', height: 250 }}
        data={points}
        margin={{ top: 30, right: 12, left: 0, bottom: 0 }}
      >
        <defs>
          <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={GREEN} stopOpacity={0.22} />
            <stop offset="100%" stopColor={GREEN} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="rgba(7,59,76,.08)" />
        <XAxis
          dataKey="label"
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          interval="preserveEnd"
          minTickGap={6}
        />
        <YAxis
          tickFormatter={moneyShort}
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          width={48}
        />
        <Tooltip
          cursor={{ stroke: 'rgba(7,59,76,.25)' }}
          content={({ active, payload }) =>
            active && payload?.length ? (
              <ChartTooltip
                title={format(parseISO(`${payload[0].payload.month}-01`), 'MMMM yyyy')}
                rows={[{ label: 'Revenue won', value: money(payload[0].payload.revenue) }]}
              />
            ) : null
          }
        />
        <Area
          type="monotone"
          dataKey="revenue"
          stroke={GREEN}
          strokeWidth={2}
          fill="url(#revenue-fill)"
          dot={{ r: 3, fill: '#fff', stroke: GREEN, strokeWidth: 2 }}
          activeDot={{ r: 5, fill: GREEN, stroke: '#fff', strokeWidth: 2 }}
          isAnimationActive={false}
        />
        {best && best.revenue > 0 && (
          <ReferenceDot
            x={best.label}
            y={best.revenue}
            r={5}
            fill={GREEN}
            stroke="#fff"
            strokeWidth={2}
            label={({ viewBox: { x, y } }: { viewBox: { x: number; y: number } }) => {
              const text = moneyShort(best.revenue)
              const width = text.length * 7.5 + 16
              return (
                <g>
                  <rect
                    x={x - width / 2}
                    y={y - 32}
                    width={width}
                    height={22}
                    rx={6}
                    fill="#073B4C"
                  />
                  <text x={x} y={y - 17} textAnchor="middle" className="peak-label">
                    {text}
                  </text>
                </g>
              )
            }}
          />
        )}
      </AreaChart>
    </section>
  )
}
