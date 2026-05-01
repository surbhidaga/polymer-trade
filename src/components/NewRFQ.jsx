import { useState } from 'react'
import useTradingStore from '../store/tradingStore'
import { GRADES, LOCATIONS } from '../engine/matchingEngine'

const SOURCES = [
  { id: 'phone',    label: '📞 Phone Call' },
  { id: 'app',      label: '📱 App / Web' },
  { id: 'mediator', label: '🤝 Mediator' },
]

const URGENCY = [
  { id: 'high',   label: '🔴 High / Urgent' },
  { id: 'medium', label: '🟡 Medium / Normal' },
  { id: 'low',    label: '🟢 Low / Flexible' },
]

const EMPTY = {
  buyer_id: '',
  buyer_name: '',
  grade_id: '',
  required_qty: '',
  max_acceptable_price: '',
  urgency_level: 'medium',
  delivery_location: 'Kathmandu',
  source: 'phone',
  mediator: '',
  notes: '',
}

export default function NewRFQ({ onNavigate }) {
  const { buyers, addDemand } = useTradingStore()
  const [form, setForm] = useState(EMPTY)
  const [useNewBuyer, setUseNewBuyer] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  function handleBuyerSelect(e) {
    const id = e.target.value
    if (!id) { setForm(f => ({ ...f, buyer_id: '', buyer_name: '' })); return }
    const buyer = buyers.find(b => b.id === id)
    if (buyer) setForm(f => ({ ...f, buyer_id: buyer.id, buyer_name: buyer.name, delivery_location: buyer.location }))
  }

  function validate() {
    if (!form.grade_id)       return 'Please select a polymer grade'
    if (!form.required_qty || Number(form.required_qty) <= 0) return 'Enter a valid quantity (MT)'
    if (!form.buyer_name)     return 'Enter or select a buyer'
    return ''
  }

  function handleSubmit(e) {
    e.preventDefault()
    const err = validate()
    if (err) { setError(err); return }

    addDemand({
      buyer_id:             form.buyer_id || `NEW-${Date.now()}`,
      buyer_name:           form.buyer_name,
      grade_id:             form.grade_id,
      required_qty:         Number(form.required_qty),
      max_acceptable_price: form.max_acceptable_price ? Number(form.max_acceptable_price) : null,
      urgency_level:        form.urgency_level,
      delivery_location:    form.delivery_location,
      source:               form.source,
      mediator:             form.mediator || null,
      notes:                form.notes,
    })

    setSubmitted(true)
    setError('')
  }

  if (submitted) {
    return (
      <div className="card" style={{ maxWidth: 520, margin: '40px auto', textAlign: 'center', padding: 40 }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>✅</div>
        <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>RFQ Recorded</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>
          Demand for <strong>{GRADES[form.grade_id]}</strong> ({form.required_qty} MT) has been added to the queue.
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="submit-btn" onClick={() => onNavigate('match')}>⚡ Run Match Engine</button>
          <button className="btn-secondary" onClick={() => { setForm(EMPTY); setSubmitted(false) }}>+ Another RFQ</button>
          <button className="btn-secondary" onClick={() => onNavigate('dashboard')}>Back to Dashboard</button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 680, margin: '0 auto' }}>
      {/* Source */}
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="card-header" style={{ marginBottom: 12 }}>
          <h3>Order Source</h3>
          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>How did this demand come in?</span>
        </div>
        <div className="radio-group">
          {SOURCES.map(s => (
            <button
              key={s.id} type="button"
              className={`radio-option ${form.source === s.id ? 'selected' : ''}`}
              onClick={() => set('source', s.id)}
            >{s.label}</button>
          ))}
        </div>
        {form.source === 'mediator' && (
          <div className="form-group" style={{ marginTop: 12 }}>
            <label className="form-label">Mediator Name</label>
            <input
              className="form-input"
              placeholder="e.g. Rajesh Kumar"
              value={form.mediator}
              onChange={e => set('mediator', e.target.value)}
            />
          </div>
        )}
      </div>

      {/* Buyer */}
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="card-header" style={{ marginBottom: 12 }}>
          <h3>Buyer / Customer</h3>
          <button type="button" className="link-btn" onClick={() => setUseNewBuyer(n => !n)}>
            {useNewBuyer ? 'Select existing' : '+ New buyer'}
          </button>
        </div>
        {useNewBuyer ? (
          <div className="form-group">
            <label className="form-label">Company Name</label>
            <input
              className="form-input"
              placeholder="e.g. ABC Plastics Pvt. Ltd."
              value={form.buyer_name}
              onChange={e => set('buyer_name', e.target.value)}
              required
            />
          </div>
        ) : (
          <div className="form-group">
            <label className="form-label">Select Buyer</label>
            <select className="form-select" onChange={handleBuyerSelect} defaultValue="">
              <option value="">— Choose existing buyer —</option>
              {buyers.map(b => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.location}) — {b.creditTier}
                </option>
              ))}
            </select>
            {form.buyer_name && (
              <div style={{ marginTop: 6, fontSize: 12, color: 'var(--success)', fontWeight: 600 }}>
                ✓ {form.buyer_name}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Grade */}
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="card-header" style={{ marginBottom: 12 }}>
          <h3>Polymer Grade</h3>
        </div>
        <div className="grade-grid">
          {Object.entries(GRADES).map(([id, name]) => (
            <button
              key={id} type="button"
              className={`grade-option ${form.grade_id === id ? 'selected' : ''}`}
              onClick={() => set('grade_id', id)}
            >{name}</button>
          ))}
        </div>
      </div>

      {/* Order Details */}
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="card-header" style={{ marginBottom: 12 }}>
          <h3>Order Details</h3>
        </div>
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">Quantity (MT) *</label>
            <input
              className="form-input"
              type="number"
              min="1"
              step="0.5"
              placeholder="e.g. 25"
              value={form.required_qty}
              onChange={e => set('required_qty', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Max Acceptable Price (Rs./kg)</label>
            <input
              className="form-input"
              type="number"
              step="0.50"
              placeholder="Optional ceiling price"
              value={form.max_acceptable_price}
              onChange={e => set('max_acceptable_price', e.target.value)}
            />
            <span className="form-hint">Leave blank if flexible</span>
          </div>
          <div className="form-group">
            <label className="form-label">Delivery Location *</label>
            <select className="form-select" value={form.delivery_location} onChange={e => set('delivery_location', e.target.value)}>
              {LOCATIONS.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Urgency Level *</label>
            <div className="radio-group" style={{ marginTop: 2 }}>
              {URGENCY.map(u => (
                <button
                  key={u.id} type="button"
                  className={`radio-option ${u.id} ${form.urgency_level === u.id ? 'selected' : ''}`}
                  onClick={() => set('urgency_level', u.id)}
                >{u.label}</button>
              ))}
            </div>
          </div>
          <div className="form-group form-full">
            <label className="form-label">Notes / Special Instructions</label>
            <textarea
              className="form-textarea"
              placeholder="e.g. Production line waiting, needs dispatch within 3 days..."
              value={form.notes}
              onChange={e => set('notes', e.target.value)}
            />
          </div>
        </div>
      </div>

      {error && (
        <div style={{ background: 'var(--danger-light)', color: 'var(--danger)', padding: '10px 14px', borderRadius: 8, fontSize: 13, fontWeight: 600, marginBottom: 14 }}>
          ⚠️ {error}
        </div>
      )}

      <div className="form-actions">
        <button type="submit" className="submit-btn">
          📋 Record RFQ & Add to Queue
        </button>
        <button type="button" className="btn-secondary" onClick={() => onNavigate('dashboard')}>
          Cancel
        </button>
      </div>
    </form>
  )
}
