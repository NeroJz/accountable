import { format, parseISO, subMonths } from 'date-fns'
import { percent } from '../../lib/format'
import { Money } from '../../ui/Money'
import { STAGE_COLOR } from '../deals/stages'
import type { Dashboard } from './api'

/** Four headline figures in one band (D1). */
export function HeadlineBand({ data }: { data: Dashboard }) {
  const h = data.headline
  const lastMonth = format(subMonths(parseISO(data.today), 1), 'MMM')
  const change = h.revenue_last_month_to_date
    ? (h.revenue_this_month - h.revenue_last_month_to_date) / h.revenue_last_month_to_date
    : null
  const closed = h.won_this_month + h.lost_this_month

  return (
    <section className="panel kband" aria-label="Headline figures">
      <div className="k">
        <p>Open pipeline · {h.open_count} deals</p>
        <div className="v">
          <Money value={h.open_value} />
        </div>
        <div className="meter" aria-hidden>
          {data.open_stages.map((s) => (
            <div
              key={s.stage}
              style={{ flexGrow: s.value, background: STAGE_COLOR[s.stage].fill }}
            />
          ))}
        </div>
        <p className="note">Across four open stages</p>
      </div>
      <div className="k">
        <p>Expected revenue</p>
        <div className="v primary-text">
          <Money value={h.expected_revenue} />
        </div>
        <div className="meter" aria-hidden>
          <div
            style={{
              width: percent(h.expected_revenue, h.open_value),
              background: 'var(--primary)',
            }}
          />
        </div>
        <p className="note">{percent(h.expected_revenue, h.open_value)} of open value</p>
      </div>
      <div className="k">
        <p>Revenue won this month</p>
        <div className="v">
          <Money value={h.revenue_this_month} />
        </div>
        <div className="meter" aria-hidden>
          <div
            style={{
              width: percent(
                h.revenue_this_month,
                Math.max(h.revenue_this_month, h.revenue_last_month_to_date),
              ),
              background: 'var(--primary)',
            }}
          />
        </div>
        <p className="note">
          {change === null ? (
            <>Nothing won by this day in {lastMonth}</>
          ) : change < 0 ? (
            <>
              <b className="alert-text">
                Down {Math.round(-change * 100)}% on {lastMonth}
              </b>{' '}
              · month to date
            </>
          ) : (
            <>
              <b className="primary-text">
                Up {Math.round(change * 100)}% on {lastMonth}
              </b>{' '}
              · month to date
            </>
          )}
        </p>
      </div>
      <div className="k">
        <p>Deals won this month</p>
        <div className="v">{h.won_this_month}</div>
        <div className="meter" aria-hidden>
          <div style={{ flexGrow: closed ? h.won_this_month : 0, background: 'var(--primary)' }} />
          <div style={{ flexGrow: closed ? h.lost_this_month : 0, background: 'var(--lost)' }} />
        </div>
        <p className="note">
          {h.lost_this_month} lost · {h.won_last_month} won in {lastMonth}
        </p>
      </div>
    </section>
  )
}
