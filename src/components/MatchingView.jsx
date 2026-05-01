import { useState, useEffect } from 'react'
import useTradingStore from '../store/tradingStore'
import { runMatchingEngine, GRADES, URGENCY_PROFILES } from '../engine/matchingEngine'

function StepCard({ step, expanded, onToggle }) {
  const resultCls = { pass: 'step-pass', fail: 'step-fail', warn: 'step-warn' }[step.result] ?? 'step-pending'
  const resultIcon = { pass: '✅', fail: '❌', warn: '⚠️' }[step.result] ?? '⏳'

  return (
    <div className={`step-card ${resultCls}`}>
      <div className="step-header" onClick={onToggle}>
        <div className="step-num">{step.step}</div>
        <div className="step-title">{step.title}</div>
        <div className="step-result">{resultIcon} {step.detail.split('|')[0].trim()}</div>
        <div style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{expanded ? '▲' : '▼'}</div>
      </div>
      {expanded && (
        <div className="step-body">
          <div className="step-detail">{step.detail}</div>
          <StepDetail step={step} />
        </div>
      )}
    </div>
  )
}

function StepDetail({ step }) {
  const { data } = step

  if (step.step === 2 && Array.isArray(data)) {
    return (
      <div className="ranked-list">
        {data.map((o, i) => (
          <div key={o.offer_id} className="ranked-item">
            <span className={`rank-pos ${i === 0 ? 'rank-1' : i === 1 ? 'rank-2' : 'rank-3'}`}>
              {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
            </span>
            <span className="rank-name">{o.seller_name}</span>
            <span className="rank-price">Rs.{o.price.toFixed(2)}/kg</span>
            <span style={{ color: 'var(--text-secondary)', fontSize: 11 }}>{o.available_qty}MT</span>
            <span className="rank-score">⭐ {o.matchScore.toFixed(3)}</span>
          </div>
        ))}
      </div>
    )
  }

  if (step.step === 3 && data?.stack) {
    const maxQty = Math.max(...data.stack.map(s => s.allocated_qty))
    return (
      <div className="supply-stack">
        {data.stack.map(s => (
          <div key={s.offer_id} className={`stack-item ${s.is_partial ? 'stack-partial' : ''}`}>
            <div className="stack-meta">
              <span className="stack-seller">{s.seller_name} {s.is_partial ? '(partial)' : ''}</span>
              <span className="stack-qty">{s.allocated_qty} MT @ Rs.{s.price.toFixed(2)}</span>
            </div>
            <div className="stack-bar">
              <div className="stack-fill" style={{ width: `${(s.allocated_qty / maxQty) * 100}%` }} />
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
              📍 {s.location} · 🚚 {s.dispatch_days}d · 💳 {s.payment_terms}
            </div>
          </div>
        ))}
        {!data.is_fulfilled && (
          <div style={{ color: 'var(--warning)', fontSize: 12, fontWeight: 600, marginTop: 8 }}>
            ⚠️ {data.unfilled_qty} MT unfilled — partial fulfillment possible
          </div>
        )}
      </div>
    )
  }

  if (step.step === 4 && data?.formula) {
    return (
      <div className="irp-formula">
        <div style={{ color: 'var(--text-secondary)', fontSize: 12 }}>Formula:</div>
        <div>({data.formula}) / total_qty</div>
        <div className="irp-result">= Rs. {data.IRP.toFixed(2)} / kg</div>
      </div>
    )
  }

  if (step.step === 5 && data?.sellPrice) {
    const m = data.marginPct
    const pillCls = m >= 4 ? 'good' : m >= 2 ? 'ok' : 'low'
    return (
      <div className="pricing-table">
        <div className="pricing-row">
          <span className="pricing-label">Internal Ref. Price (IRP)</span>
          <span className="pricing-value">Rs. {data.IRP.toFixed(2)} / kg</span>
        </div>
        <div className="pricing-row">
          <span className="pricing-label">Base Spread ({['high','medium','low'].find(u => URGENCY_PROFILES[u]?.baseSpread === data.baseSpread) ?? ''} urgency)</span>
          <span className="pricing-value plus">+ Rs. {data.baseSpread.toFixed(2)}</span>
        </div>
        {data.complexityPremium > 0 && (
          <div className="pricing-row">
            <span className="pricing-label">Multi-seller complexity</span>
            <span className="pricing-value plus">+ Rs. {data.complexityPremium.toFixed(2)}</span>
          </div>
        )}
        <div className="pricing-row">
          <span className="pricing-label">Volatility buffer ({data.hoursLeft.toFixed(1)}h validity)</span>
          <span className="pricing-value plus">+ Rs. {data.volatilityBuf.toFixed(2)}</span>
        </div>
        <div className="pricing-row divider total">
          <span>SELL PRICE</span>
          <span className="pricing-value result">Rs. {data.sellPrice.toFixed(2)} / kg</span>
        </div>
        <div style={{ marginTop: 10, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <span className={`margin-pill ${pillCls}`}>Margin: {data.marginPct.toFixed(2)}%</span>
          <span className="margin-pill ok" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
            Trade value: Rs. {(data.tradeValue / 100_000).toFixed(2)}L
          </span>
          <span className={`margin-pill good`}>
            Gross profit: Rs. {(data.grossProfit / 1000).toFixed(1)}K
          </span>
        </div>
      </div>
    )
  }

  if (step.step === 6 && data?.checks) {
    return (
      <div className="risk-checks">
        {data.checks.map(c => (
          <div key={c.id} className={`risk-check ${c.severity === 'high' ? 'high' : c.severity === 'warn' ? 'warn' : 'ok'}`}>
            <span style={{ fontSize: 14 }}>{c.icon}</span>
            <span className="risk-check-label">{c.label}</span>
            <span className="risk-check-msg">{c.message}</span>
          </div>
        ))}
      </div>
    )
  }

  return null
}

export default function MatchingView({ onNavigate }) {
  const { demands, offers, buyers, sellerExposures, setActiveQuote, activeQuote, confirmTrade } = useTradingStore()
  const pendingDemands = demands.filter(d => d.status === 'pending')

  const [selectedId, setSelectedId] = useState(pendingDemands[0]?.demand_id ?? null)
  const [result, setResult] = useState(null)
  const [expandedSteps, setExpandedSteps] = useState({})
  const [running, setRunning] = useState(false)
  const [toast, setToast] = useState(null)

  const selected = demands.find(d => d.demand_id === selectedId)

  // Auto-select first pending demand
  useEffect(() => {
    if (!selectedId && pendingDemands.length > 0) {
      setSelectedId(pendingDemands[0].demand_id)
    }
  }, [pendingDemands.length])

  function showToast(msg, type = 'success') {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  function runEngine() {
    if (!selected) return
    setRunning(true)
    setResult(null)
    setExpandedSteps({})

    // Slight delay for visual feedback
    setTimeout(() => {
      const buyer = buyers.find(b => b.id === selected.buyer_id) ?? null
      const res = runMatchingEngine(selected, offers, buyer, sellerExposures)
      setResult(res)
      setActiveQuote(res.status === 'READY_TO_QUOTE' || res.status === 'NEEDS_REVIEW' ? res : null)
      // Auto-expand all steps
      const expanded = {}
      res.steps.forEach(s => { expanded[s.step] = true })
      setExpandedSteps(expanded)
      setRunning(false)
    }, 600)
  }

  function handleLockTrade() {
    if (!result) return
    confirmTrade(result)
    showToast('🎉 Trade locked! Supply reserved.', 'success')
    setResult(null)
    onNavigate('trades')
  }

  function toggleStep(num) {
    setExpandedSteps(e => ({ ...e, [num]: !e[num] }))
  }

  function fmtValidity(ts) {
    const d = new Date(ts)
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  }

  const statusMap = {
    READY_TO_QUOTE: { label: 'Ready to Quote', color: 'var(--success)', bg: 'success' },
    NEEDS_REVIEW:   { label: 'Review Required', color: 'var(--warning)', bg: 'review' },
    PARTIAL_FILL:   { label: 'Partial Fill Only', color: 'var(--warning)', bg: 'partial' },
    BLOCKED:        { label: 'Blocked — Manual Approval', color: 'var(--danger)', bg: 'blocked' },
    NO_SUPPLY:      { label: 'No Supply Available', color: 'var(--danger)', bg: 'blocked' },
  }

  return (
    <div className="matching-layout">
      {/* Left: Demand Selector */}
      <div>
        <div className="card" style={{ marginBottom: 14 }}>
          <div className="card-header" style={{ marginBottom: 12 }}>
            <h3>Select Demand</h3>
            <button className="link-btn" onClick={() => onNavigate('rfq')}>+ New RFQ</button>
          </div>

          {pendingDemands.length === 0 ? (
            <div className="empty-state">
              No pending demands.
              <br />
              <button className="link-btn" style={{ marginTop: 8 }} onClick={() => onNavigate('rfq')}>
                Create one →
              </button>
            </div>
          ) : (
            <div className="demand-selector">
              {pendingDemands.map(d => (
                <div
                  key={d.demand_id}
                  className={`demand-select-item ${selectedId === d.demand_id ? 'active' : ''}`}
                  onClick={() => { setSelectedId(d.demand_id); setResult(null) }}
                >
                  <div className="demand-select-grade">{GRADES[d.grade_id]}</div>
                  <div className="demand-select-meta">
                    {d.required_qty} MT · {d.delivery_location}
                    {' · '}
                    <span style={{ textTransform: 'uppercase', fontSize: 11, fontWeight: 700,
                      color: d.urgency_level === 'high' ? 'var(--danger)' : d.urgency_level === 'medium' ? 'var(--warning)' : 'var(--success)' }}>
                      {d.urgency_level}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 3 }}>
                    {d.buyer_name}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Demand Summary */}
        {selected && (
          <div className="card">
            <h3 style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>Demand Details</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Grade</span>
                <span style={{ fontWeight: 700 }}>{GRADES[selected.grade_id]}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Quantity</span>
                <span style={{ fontWeight: 700 }}>{selected.required_qty} MT</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Delivery</span>
                <span style={{ fontWeight: 700 }}>{selected.delivery_location}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Urgency</span>
                <span style={{ fontWeight: 700, color: selected.urgency_level === 'high' ? 'var(--danger)' : selected.urgency_level === 'medium' ? 'var(--warning)' : 'var(--success)', textTransform: 'uppercase' }}>
                  {selected.urgency_level}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Buyer</span>
                <span style={{ fontWeight: 600, fontSize: 12, textAlign: 'right', maxWidth: '60%' }}>{selected.buyer_name}</span>
              </div>
              {selected.max_acceptable_price && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Max Price</span>
                  <span style={{ fontWeight: 700 }}>Rs. {selected.max_acceptable_price}/kg</span>
                </div>
              )}
              {selected.notes && (
                <div style={{ background: 'var(--warning-light)', padding: '8px 10px', borderRadius: 6, fontSize: 12, color: 'var(--warning)', marginTop: 4 }}>
                  📝 {selected.notes}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Right: Match Results */}
      <div className="match-panel">
        <button
          className="run-match-btn"
          onClick={runEngine}
          disabled={!selected || running}
        >
          {running ? '⏳ Running matching engine...' : '⚡ Run Matching Engine'}
        </button>

        {!result && !running && (
          <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--text-secondary)' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>⚡</div>
            <div style={{ fontSize: 14 }}>Select a demand and click Run to see the matching results</div>
          </div>
        )}

        {result && (
          <>
            {/* Steps */}
            <div className="steps-container">
              {result.steps.map(step => (
                <StepCard
                  key={step.step}
                  step={step}
                  expanded={!!expandedSteps[step.step]}
                  onToggle={() => toggleStep(step.step)}
                />
              ))}
            </div>

            {/* Quote Box */}
            {result.pricing && (
              <div className={`quote-box ${statusMap[result.status]?.bg ?? ''}`}>
                <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8, opacity: 0.7 }}>
                  {statusMap[result.status]?.label}
                </div>

                {result.pricing && (
                  <>
                    <div className="quote-price">Rs. {result.pricing.sellPrice.toFixed(2)}</div>
                    <div className="quote-unit">per kg · {result.supplyStack.total_allocated} MT</div>
                    <div className="quote-meta">
                      Quote ID: <strong>{result.quoteId}</strong><br />
                      Total Trade Value: <strong>Rs. {(result.pricing.tradeValue / 100_000).toFixed(2)}L</strong><br />
                      Gross Profit: <strong>Rs. {(result.pricing.grossProfit / 1_000).toFixed(1)}K</strong><br />
                      Valid until: <strong>{fmtValidity(result.pricing.validUntil)}</strong> ({result.pricing.hoursLeft.toFixed(1)}h)
                    </div>
                  </>
                )}

                <div className="quote-actions">
                  {(result.status === 'READY_TO_QUOTE' || result.status === 'NEEDS_REVIEW') && (
                    <button className="lock-btn" onClick={handleLockTrade}>
                      🔐 Lock Trade & Reserve Supply
                    </button>
                  )}
                  <button className="share-btn" onClick={() => {
                    const text = `PolyTrade Nepal Quote\nGrade: ${GRADES[result.demand.grade_id]}\nQty: ${result.supplyStack.total_allocated} MT\nPrice: Rs. ${result.pricing.sellPrice.toFixed(2)}/kg\nTotal: Rs. ${(result.pricing.tradeValue/100_000).toFixed(2)}L\nValid: ${fmtValidity(result.pricing.validUntil)}\nRef: ${result.quoteId}`
                    navigator.clipboard?.writeText(text)
                    showToast('Quote copied to clipboard')
                  }}>
                    📋 Copy Quote
                  </button>
                  <button className="share-btn" onClick={() => { setResult(null); setExpandedSteps({}) }}>
                    ↺ Reset
                  </button>
                </div>
              </div>
            )}

            {result.status === 'NO_SUPPLY' && (
              <div className="quote-box blocked" style={{ padding: 28 }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>📵</div>
                <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 6 }}>No Supply Available</div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  No active seller offers for {GRADES[result.demand?.grade_id]}. Trigger manual sourcing.
                </div>
                <button className="share-btn" style={{ marginTop: 16 }} onClick={() => onNavigate('offers')}>
                  ➕ Add Seller Offer
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Toast */}
      {toast && (
        <div className={`toast ${toast.type}`}>{toast.msg}</div>
      )}
    </div>
  )
}
