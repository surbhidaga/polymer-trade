import useTradingStore from '../store/tradingStore'
import { RISK_CONFIG, GRADES } from '../engine/matchingEngine'

const SELLER_NAMES = {
  S001: 'Reliance Industries',
  S002: 'IOCL Polymers (Haldia)',
  S003: 'Supreme Petrochem',
  S004: 'Nepal Trading Co.',
  S005: 'Kolkata Polymers Ltd.',
}

function fmtLakh(v) {
  if (v >= 10_000_000) return `${(v / 10_000_000).toFixed(2)}Cr`
  return `${(v / 100_000).toFixed(2)}L`
}

function ExposureBar({ sellerId, exposure, limit }) {
  const pct = Math.min(100, (exposure / limit) * 100)
  const cls  = pct >= 80 ? 'high' : pct >= 50 ? 'medium' : 'low'
  const name = SELLER_NAMES[sellerId] ?? sellerId
  return (
    <div className="exposure-bar">
      <div className="exposure-meta">
        <span className="exposure-seller">{name}</span>
        <span className="exposure-amount">Rs.{fmtLakh(exposure)} / Rs.{fmtLakh(limit)}</span>
      </div>
      <div className="exp-bar-bg">
        <div className={`exp-bar-fill ${cls}`} style={{ width: `${pct}%` }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-secondary)' }}>
        <span>{pct.toFixed(1)}% utilized</span>
        <span style={{ color: cls === 'high' ? 'var(--danger)' : cls === 'medium' ? 'var(--warning)' : 'var(--success)', fontWeight: 700 }}>
          {cls === 'high' ? '🔴 High Risk' : cls === 'medium' ? '🟡 Watch' : '🟢 Safe'}
        </span>
      </div>
    </div>
  )
}

export default function RiskMonitor() {
  const { sellerExposures, offers, trades, demands } = useTradingStore()
  const now = Date.now()

  const activeOffers    = offers.filter(o => o.status === 'active' && o.validity_end_time > now)
  const activeTrades    = trades.filter(t => t.status === 'active')
  const pendingDemands  = demands.filter(d => d.status === 'pending')

  const totalExposure   = Object.values(sellerExposures).reduce((s, v) => s + v, 0)
  const highRiskSellers = Object.entries(sellerExposures).filter(([, v]) => v / RISK_CONFIG.maxSellerExposureNPR >= 0.8)

  const todayTrades = trades.filter(t => t.created_at > now - 86_400_000)
  const avgMargin   = todayTrades.length
    ? (todayTrades.reduce((s, t) => s + t.margin_pct, 0) / todayTrades.length)
    : null

  // Grade concentration risk
  const gradeQty = {}
  activeOffers.forEach(o => {
    gradeQty[o.grade_id] = (gradeQty[o.grade_id] || 0) + o.available_qty
  })
  const totalQty = activeOffers.reduce((s, o) => s + o.available_qty, 0)

  return (
    <div>
      {/* System Health Summary */}
      <div className="stats-grid" style={{ marginBottom: 20 }}>
        <div className={`stat-card ${highRiskSellers.length > 0 ? 'warning' : 'success'}`}>
          <div className="stat-value">{highRiskSellers.length}</div>
          <div className="stat-label">High-Risk Sellers</div>
          <div className="stat-sub">{highRiskSellers.length > 0 ? 'Review exposure' : 'All clear'}</div>
        </div>
        <div className="stat-card primary">
          <div className="stat-value">Rs.{fmtLakh(totalExposure)}</div>
          <div className="stat-label">Total Seller Exposure</div>
          <div className="stat-sub">Across {Object.keys(sellerExposures).length} sellers</div>
        </div>
        <div className={`stat-card ${avgMargin !== null && avgMargin < 2 ? 'warning' : 'success'}`}>
          <div className="stat-value">{avgMargin !== null ? `${avgMargin.toFixed(2)}%` : '—'}</div>
          <div className="stat-label">Today's Avg Margin</div>
          <div className="stat-sub">Min required: {RISK_CONFIG.minSpreadPct}%</div>
        </div>
        <div className="stat-card muted">
          <div className="stat-value">{activeTrades.length}</div>
          <div className="stat-label">Active Trades</div>
          <div className="stat-sub">{pendingDemands.length} pending demands</div>
        </div>
      </div>

      <div className="risk-grid">
        {/* Seller Exposure */}
        <div className="card">
          <div className="card-header">
            <h3>Seller Exposure</h3>
            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
              Limit: Rs.{fmtLakh(RISK_CONFIG.maxSellerExposureNPR)} each
            </span>
          </div>
          {Object.keys(sellerExposures).length === 0 ? (
            <div className="empty-state">No seller exposure data</div>
          ) : (
            Object.entries(sellerExposures).map(([id, exp]) => (
              <ExposureBar
                key={id}
                sellerId={id}
                exposure={exp}
                limit={RISK_CONFIG.maxSellerExposureNPR}
              />
            ))
          )}
        </div>

        {/* Risk Config */}
        <div className="card">
          <div className="card-header">
            <h3>Risk Configuration</h3>
          </div>
          <div>
            <div className="metric-row">
              <span className="metric-label">Max Seller Exposure</span>
              <span className="metric-value metric-ok">Rs.{fmtLakh(RISK_CONFIG.maxSellerExposureNPR)}</span>
            </div>
            <div className="metric-row">
              <span className="metric-label">Min Spread Threshold</span>
              <span className="metric-value metric-ok">{RISK_CONFIG.minSpreadPct}%</span>
            </div>
            <div className="metric-row">
              <span className="metric-label">Max Spread Sanity Check</span>
              <span className="metric-value metric-warn">{RISK_CONFIG.maxSpreadPct}%</span>
            </div>
            <div className="metric-row">
              <span className="metric-label">Premium Buyer Credit Limit</span>
              <span className="metric-value metric-ok">Rs.{fmtLakh(RISK_CONFIG.creditLimits.premium)}</span>
            </div>
            <div className="metric-row">
              <span className="metric-label">Standard Buyer Credit Limit</span>
              <span className="metric-value metric-warn">Rs.{fmtLakh(RISK_CONFIG.creditLimits.standard)}</span>
            </div>
            <div className="metric-row">
              <span className="metric-label">Cash-Only Buyer Policy</span>
              <span className="metric-value" style={{ color: 'var(--danger)' }}>Advance Required</span>
            </div>
          </div>
        </div>

        {/* Supply Concentration */}
        <div className="card">
          <div className="card-header">
            <h3>Supply Concentration</h3>
            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{totalQty} MT total</span>
          </div>
          {Object.keys(gradeQty).length === 0 ? (
            <div className="empty-state">No active offers</div>
          ) : (
            Object.entries(gradeQty).map(([grade, qty]) => {
              const pct  = totalQty > 0 ? (qty / totalQty) * 100 : 0
              const risk = pct > 60 ? 'high' : pct > 40 ? 'medium' : 'low'
              return (
                <div key={grade} style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                    <span style={{ fontWeight: 600 }}>{GRADES[grade]}</span>
                    <span style={{ color: 'var(--text-secondary)' }}>{qty} MT ({pct.toFixed(1)}%)</span>
                  </div>
                  <div className="exp-bar-bg">
                    <div className={`exp-bar-fill ${risk}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Offer Expiry Alerts */}
        <div className="card">
          <div className="card-header">
            <h3>Expiry Alerts</h3>
            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Next 4 hours</span>
          </div>
          {(() => {
            const expiringSoon = activeOffers
              .filter(o => o.validity_end_time - now < 4 * 3_600_000)
              .sort((a, b) => a.validity_end_time - b.validity_end_time)

            if (expiringSoon.length === 0) {
              return <div className="empty-state">No offers expiring in the next 4 hours ✅</div>
            }

            return expiringSoon.map(o => {
              const minsLeft = Math.floor((o.validity_end_time - now) / 60_000)
              const isCrit   = minsLeft < 60
              return (
                <div key={o.offer_id} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '8px 10px', marginBottom: 6,
                  background: isCrit ? 'var(--danger-light)' : 'var(--warning-light)',
                  borderRadius: 6, fontSize: 12,
                }}>
                  <div>
                    <div style={{ fontWeight: 700 }}>{o.seller_name}</div>
                    <div style={{ color: 'var(--text-secondary)' }}>{GRADES[o.grade_id]} · {o.available_qty} MT</div>
                  </div>
                  <div style={{
                    fontWeight: 800, fontSize: 13,
                    color: isCrit ? 'var(--danger)' : 'var(--warning)',
                  }}>
                    {minsLeft >= 60 ? `${Math.floor(minsLeft / 60)}h ${minsLeft % 60}m` : `${minsLeft}m`}
                  </div>
                </div>
              )
            })
          })()}
        </div>

        {/* System Controls Summary */}
        <div className="card full-width" style={{ gridColumn: '1 / -1' }}>
          <div className="card-header">
            <h3>Trade Evolution Roadmap</h3>
            <span style={{ fontSize: 11, color: 'var(--success)', fontWeight: 700 }}>Current: Phase 1</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
            {[
              {
                phase: 'Phase 1 — Now',
                title: 'Manual-Assisted',
                color: 'var(--success)',
                bg: 'var(--success-light)',
                items: [
                  '✅ Ops approves each seller selection',
                  '✅ Semi-automated pricing via engine',
                  '✅ Risk checks flag for review',
                  '✅ Phone + app + mediator intake',
                ],
              },
              {
                phase: 'Phase 2 — 6 months',
                title: 'Rule-Based Auto-Match',
                color: 'var(--warning)',
                bg: 'var(--warning-light)',
                items: [
                  '⏳ Engine auto-selects sellers',
                  '⏳ Ops monitors exceptions only',
                  '⏳ Auto-quote within limits',
                  '⏳ Buyer self-serve RFQ portal',
                ],
              },
              {
                phase: 'Phase 3 — 18 months',
                title: 'Predictive / OfBusiness Path',
                color: 'var(--accent)',
                bg: 'var(--accent-light)',
                items: [
                  '🔮 Anticipate demand from patterns',
                  '🔮 Pre-lock seller inventory',
                  '🔮 Arbitrage inter-seller price moves',
                  '🔮 Embedded credit / financing',
                ],
              },
            ].map(p => (
              <div key={p.phase} style={{ padding: 16, background: p.bg, borderRadius: 10 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: p.color, textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 4 }}>
                  {p.phase}
                </div>
                <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 10 }}>{p.title}</div>
                {p.items.map((item, i) => (
                  <div key={i} style={{ fontSize: 12, marginBottom: 5, color: 'var(--text-secondary)' }}>{item}</div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
