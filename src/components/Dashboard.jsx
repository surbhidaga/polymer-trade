import useTradingStore from '../store/tradingStore'
import { GRADES } from '../engine/matchingEngine'

function fmtLakh(v) {
  if (v >= 10_000_000) return `Rs.${(v / 10_000_000).toFixed(2)}Cr`
  if (v >= 100_000)    return `Rs.${(v / 100_000).toFixed(2)}L`
  return `Rs.${v.toLocaleString()}`
}

function StatCard({ label, value, sub, color = 'primary', onClick }) {
  return (
    <div className={`stat-card ${color} ${onClick ? 'clickable' : ''}`} onClick={onClick}>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  )
}

function UrgencyBadge({ level }) {
  const map = { high: 'badge badge-high', medium: 'badge badge-medium', low: 'badge badge-low' }
  return <span className={map[level] ?? 'badge'}>{level?.toUpperCase()}</span>
}

function SourceBadge({ source }) {
  const map = { phone: 'badge badge-phone', app: 'badge badge-app', mediator: 'badge badge-mediator' }
  return <span className={map[source] ?? 'badge'}>{source}</span>
}

export default function Dashboard({ onNavigate }) {
  const { offers, demands, trades } = useTradingStore()
  const now = Date.now()

  const activeOffers  = offers.filter(o => o.status === 'active' && o.validity_end_time > now)
  const pendingDemands = demands.filter(d => d.status === 'pending')
  const todayTrades   = trades.filter(t => t.created_at > now - 86_400_000)
  const totalQty      = activeOffers.reduce((s, o) => s + o.available_qty, 0)
  const todayValue    = todayTrades.reduce((s, t) => s + (t.trade_value || t.sell_price * t.qty * 1000), 0)
  const avgMargin     = todayTrades.length
    ? (todayTrades.reduce((s, t) => s + t.margin_pct, 0) / todayTrades.length).toFixed(2)
    : null

  // Grade breakdown for supply table
  const gradeBreakdown = {}
  activeOffers.forEach(o => {
    if (!gradeBreakdown[o.grade_id]) gradeBreakdown[o.grade_id] = { qty: 0, count: 0, minPrice: Infinity }
    gradeBreakdown[o.grade_id].qty     += o.available_qty
    gradeBreakdown[o.grade_id].count   += 1
    gradeBreakdown[o.grade_id].minPrice = Math.min(gradeBreakdown[o.grade_id].minPrice, o.price)
  })

  return (
    <div>
      {/* Stats */}
      <div className="stats-grid" style={{ marginBottom: 20 }}>
        <StatCard
          label="Pending Demands"
          value={pendingDemands.length}
          sub="Awaiting match & quote"
          color="warning"
          onClick={() => onNavigate('rfq')}
        />
        <StatCard
          label="Active Offers"
          value={activeOffers.length}
          sub={`${totalQty} MT available`}
          color="primary"
          onClick={() => onNavigate('offers')}
        />
        <StatCard
          label="Trades Today"
          value={todayTrades.length}
          sub={todayTrades.length > 0 ? `${fmtLakh(todayValue)} value` : 'No trades yet'}
          color="success"
          onClick={() => onNavigate('trades')}
        />
        <StatCard
          label="Avg Margin"
          value={avgMargin ? `${avgMargin}%` : '—'}
          sub="Blended margin today"
          color="muted"
        />
      </div>

      {/* Quick Actions */}
      <div className="section">
        <div className="section-title">Quick Actions</div>
        <div className="quick-actions">
          <button className="quick-btn primary" onClick={() => onNavigate('rfq')}>
            📋 New RFQ / Buyer Order
          </button>
          <button className="quick-btn secondary" onClick={() => onNavigate('match')}>
            ⚡ Run Match Engine
          </button>
          <button className="quick-btn secondary" onClick={() => onNavigate('offers')}>
            ➕ Add Seller Offer
          </button>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Pending Demands */}
        <div className="card">
          <div className="card-header">
            <h3>Pending Demands ({pendingDemands.length})</h3>
            <button className="link-btn" onClick={() => onNavigate('rfq')}>+ Add New</button>
          </div>
          {pendingDemands.length === 0 ? (
            <div className="empty-state">No pending demands — all caught up!</div>
          ) : (
            <div className="demand-list">
              {pendingDemands.map(d => (
                <div key={d.demand_id} className="demand-item">
                  <div className="demand-grade">{GRADES[d.grade_id]}</div>
                  <div className="demand-meta">
                    <span className="badge badge-qty">{d.required_qty} MT</span>
                    <UrgencyBadge level={d.urgency_level} />
                    <SourceBadge source={d.source} />
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{d.delivery_location}</span>
                  </div>
                  <div className="demand-buyer">{d.buyer_name}</div>
                  {d.notes && <div className="demand-source" style={{ marginBottom: 8 }}>{d.notes}</div>}
                  <button className="match-btn" onClick={() => onNavigate('match')}>
                    ⚡ Find Match
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Supply Overview */}
        <div className="card">
          <div className="card-header">
            <h3>Supply Overview</h3>
            <button className="link-btn" onClick={() => onNavigate('offers')}>View All</button>
          </div>
          <div>
            <div className="supply-header">
              <span>Grade</span>
              <span>Qty (MT)</span>
              <span>Offers</span>
              <span>Low Price</span>
            </div>
            {Object.keys(gradeBreakdown).length === 0 ? (
              <div className="empty-state">No active offers</div>
            ) : (
              Object.entries(gradeBreakdown).map(([grade, info]) => (
                <div key={grade} className="supply-row">
                  <span className="grade-tag">{GRADES[grade]}</span>
                  <span className="qty-val">{info.qty}</span>
                  <span>{info.count}</span>
                  <span className="price-val">Rs.{info.minPrice.toFixed(1)}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Trades */}
        <div className="card full-width">
          <div className="card-header">
            <h3>Recent Trades</h3>
            <button className="link-btn" onClick={() => onNavigate('trades')}>View All</button>
          </div>
          {trades.length === 0 ? (
            <div className="empty-state">No trades yet</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Trade ID</th>
                  <th>Buyer</th>
                  <th>Grade</th>
                  <th>Qty</th>
                  <th>Sell Price</th>
                  <th>Margin</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {trades.slice(0, 6).map(t => (
                  <tr key={t.trade_id}>
                    <td><code style={{ fontSize: 11 }}>{t.trade_id}</code></td>
                    <td>{t.buyer_name}</td>
                    <td className="grade-tag">{GRADES[t.grade] ?? t.grade}</td>
                    <td>{t.qty} MT</td>
                    <td className="price-val">Rs.{t.sell_price.toFixed(2)}</td>
                    <td className={`price-val ${t.margin_pct > 4 ? 'margin-good' : t.margin_pct > 2 ? 'margin-ok' : 'margin-low'}`}>
                      {t.margin_pct.toFixed(2)}%
                    </td>
                    <td><span className={`badge badge-${t.status}`}>{t.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
