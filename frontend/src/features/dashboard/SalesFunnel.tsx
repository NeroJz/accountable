import { Funnel, FunnelChart, LabelList } from 'recharts'
import { moneyShort, percent } from '../../lib/format'
import { STAGE_COLOR, STAGE_LABEL } from '../deals/stages'
import type { Dashboard } from './api'

const ROW = 48

/** The value reaching each stage from New to Won, with each step's share of the one before (D5). */
export function SalesFunnel({ data }: { data: Dashboard }) {
  const steps = data.funnel.map((step, i) => ({
    ...step,
    name: STAGE_LABEL[step.stage],
    fill: STAGE_COLOR[step.stage].fill,
    ink: STAGE_COLOR[step.stage].ink,
    share:
      i === 0
        ? 'Every deal starts here'
        : `${percent(step.value, data.funnel[i - 1].value)} of ${STAGE_LABEL[data.funnel[i - 1].stage]}`,
  }))
  return (
    <section className="panel chart-panel">
      <div className="panel-head">
        <div>
          <h2>Sales funnel</h2>
          <p>Value reaching each stage</p>
        </div>
      </div>
      <div className="funnel-wrap">
        <FunnelChart
          width={300}
          height={ROW * steps.length}
          margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
        >
          <Funnel
            data={steps}
            dataKey="value"
            nameKey="name"
            lastShapeType="rectangle"
            stroke="var(--panel)"
            strokeWidth={2}
            isAnimationActive={false}
          >
            <LabelList
              dataKey="value"
              content={({ x, y, width, height, value, index }) => (
                <text
                  x={Number(x) + Number(width) / 2}
                  y={Number(y) + Number(height) / 2 + 4}
                  textAnchor="middle"
                  className="funnel-value"
                  fill={steps[index!].ink}
                >
                  {moneyShort(Number(value))}
                </text>
              )}
            />
          </Funnel>
        </FunnelChart>
        <ol className="funnel-labels">
          {steps.map((step) => (
            <li key={step.stage} style={{ height: ROW }}>
              <b>{step.name}</b>
              <small className="muted">{step.share}</small>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
