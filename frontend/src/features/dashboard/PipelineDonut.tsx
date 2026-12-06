import { Pie, PieChart, Tooltip } from 'recharts'
import { money, moneyShort } from '../../lib/format'
import { Money } from '../../ui/Money'
import { STAGE_COLOR, STAGE_LABEL } from '../deals/stages'
import type { Dashboard } from './api'
import { ChartTooltip } from './ChartTooltip'

/** Open value by stage as a donut, with a legend of count, value and expected revenue (D4). */
export function PipelineDonut({ data }: { data: Dashboard }) {
  const slices = data.open_stages.map((s) => ({
    ...s,
    name: STAGE_LABEL[s.stage],
    fill: STAGE_COLOR[s.stage].fill,
  }))
  return (
    <section className="panel chart-panel">
      <div className="panel-head">
        <div>
          <h2>Open pipeline</h2>
          <p>Value by stage</p>
        </div>
      </div>
      <div className="donut-wrap">
        <div className="donut">
          <PieChart width={170} height={170}>
            <Pie
              data={slices}
              dataKey="value"
              nameKey="name"
              innerRadius={58}
              outerRadius={82}
              paddingAngle={2}
              stroke="var(--panel)"
              strokeWidth={2}
              startAngle={90}
              endAngle={-270}
              isAnimationActive={false}
            />
            <Tooltip
              content={({ active, payload }) =>
                active && payload?.length ? (
                  <ChartTooltip
                    title={String(payload[0].name)}
                    rows={[
                      {
                        label: 'Open value',
                        value: money(Number(payload[0].value)),
                        color: String(payload[0].payload.fill),
                      },
                    ]}
                  />
                ) : null
              }
            />
          </PieChart>
          <div className="donut-center">
            <b className="mono">{moneyShort(data.headline.open_value)}</b>
            <span>open value</span>
            <span className="mono primary-text">
              {moneyShort(data.headline.expected_revenue)} exp.
            </span>
          </div>
        </div>
        <ul className="donut-legend">
          {slices.map((s) => (
            <li key={s.stage}>
              <i style={{ background: s.fill }} />
              <span>
                <span className="donut-legend-row">
                  <span>
                    <b>{s.name}</b> <span className="muted">{s.count}</span>
                  </span>
                  <Money value={s.value} />
                </span>
                <small className="mono">Expected {money(s.expected_revenue)}</small>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
