import { useState } from 'react'
import useTradingStore from '../store/tradingStore'
import { GRADES } from '../engine/matchingEngine'

function fmtDate(ts) {
  return new Date(ts).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

function fmtLakh(v) {
  if (!v) return '—'
  if (v >= 10_000_000) return `Rs.${(v / 10_000_000).toFixed(2)}Cr`
  if (v >= 100_000)    return `Rs.${(v / 100_000).toFixed(2)}L`
  return `Rs.${v.toLocaleString()}`
}

export default function Trades() {
  const { trades } = useTradingStore()
  const [tab, setTab] = useState('all')
  const [expanded, setExpanded] = useState(null)

  const filtered = tab === 'all'
    ? trades
    : trades.filter(t => t.status === tab)

  const tabs = [
    { id: 'all',       label: 'All Trades' },
    { id: 'active',    label: 'Active' },
    { id: 'completed', label: 'Completed' },
  ]

  const totalValue  = filtered.reduce((s, t) => s + (t.trade_value || t.sell_price * t.qty * 1000), 0)
  const totalProfit = filtered.reduce((s, t) => s + (t.gross_profit || 0), 0)
  const avgMargin   = filtered.length
    ? (filtered.reduce((s, t) => s + t.margin_pct, 0) / filtered.length).toFixed(2)
    : '—'

  return (
    <div>
      {/* Summary Row */}
      <div className="stats-grid" style={{ marginBottom: 20 }}>
        <div className="stat-card primary">
          <div className="stat-value">{filtered.length}</div>
          <div className="stat-label">Total Trades</div>
        </div>
        <div className="stat-card success">
          <div className="stat-value">{fmtLakh(totalValue)}</div>
          <div className="stat-label">Total Trade Value</div>
        </div>
        <div className="stat-card success">
          <div className="stat-value">{totalProfit > 0 ? fmtLakh(totalProfit) : '—'}</div>
          <div className="stat-label">Gross Profit</div>
        </div>
        <div className="stat-card muted">
          <div className="stat-value">{avgMargin}{avgMargin !== '—' ? '%' : ''}</div>
          <div className="stat-label">Avg Margin</div>
        </div>
      </div>

      <div className="card">
        <div className="trades-tabs">
          {tabs.map(t => (
            <button
              key={t.id}
              className={`trade-tab ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
              {' '}
              <span style={{ fontSize: 11, opacity: 0.7 }}>
                ({trades.filter(tr => t.id === 'all' || tr.status === t.id).length})
              </span>
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state" style={{ padding: 48 }}>No trades in this category</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Trade ID</th>
                <th>Date & Time</th>
                <th>Buyer</th>
                <th>Grade</th>
                <th>Qty</th>
                <th>Buy Price</th>
                <th>Sell Price</th>
                <th>Margin</th>
                <th>Value</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(t => (
                <>
                  <tr key={t.trade_id} style={{ cursor: 'pointer' }} onClick={() => setExpanded(expanded === t.trade_id ? null : t.trade_id)}>
                    <td><code style={{ fontSize: 11 }}>{t.trade_id}</code></td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{fmtDate(t.created_at)}</td>
                    <td style={{ fontWeight: 600 }}>{t.buyer_name}</td>
                    <td className="grade-tag">{GRADES[t.grade] ?? t.grade}</td>
                    <td style={{ fontWeight: 700 }}>{t.qty} MT</td>
                    <td className="price-val">Rs.{t.buy_price.toFixed(2)}</td>
                    <td className="price-val">Rs.{t.sell_price.toFixed(2)}</td>
                    <td className={t.margin_pct >= 4 ? 'margin-good' : t.margin_pct >= 2 ? 'margin-ok' : 'margin-low'} style={{ fontWeight: 700 }}>
                      {t.margin_pct.toFixed(2)}%
                    </td>
                    <td style={{ fontSize: 12 }}>{fmtLakh(t.trade_value || t.sell_price * t.qty * 1000)}</td>
                    <td><span className={`badge badge-${t.status}`}>{t.status}</span></td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>
                      {expanded === t.trade_id ? '▲' : '▼'}
                    </td>
                  </tr>
                  {expanded === t.trade_id && t.supply_stack?.length > 0 && (
                    <tr key={`${t.trade_id}-expand`}>
                      <td colSpan={11} style={{ padding: 0 }}>
                        <div className="trade-detail-expand">
                          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                            Supply Stack
                          </div>
                          <div className="supply-stack-mini">
                            {t.supply_stack.map((s, i) => (
                              <div key={i} className="stack-mini-item">
                                <span style={{ fontWeight: 700 }}>{s.seller_name}</span>
                                <span>{s.allocated_qty} MT</span>
                                <span className="price-val">Rs.{s.price.toFixed(2)}/kg</span>
                                <span style={{ color: 'var(--text-secondary)', fontSize: 11 }}>
                                  Rs.{(s.price * s.allocated_qty * 1000 / 100_000).toFixed(2)}L buy value
                                </span>
                              </div>
                            ))}
                          </div>
                          <div style={{ marginTop: 10, fontSize: 12, display: 'flex', gap: 20 }}>
                            <span>
                              Blended buy: <strong>Rs.{t.buy_price.toFixed(2)}/kg</strong>
                            </span>
                            <span>
                              Gross spread: <strong>Rs.{(t.sell_price - t.buy_price).toFixed(2)}/kg</strong>
                            </span>
                            {t.gross_profit && (
                              <span>
                                Gross profit: <strong style={{ color: 'var(--success)' }}>{fmtLakh(t.gross_profit)}</strong>
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
