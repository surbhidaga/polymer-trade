import { useState } from 'react'
import useTradingStore from '../store/tradingStore'
import { GRADES, LOCATIONS } from '../engine/matchingEngine'

function validityLabel(ts) {
  const diff = ts - Date.now()
  if (diff <= 0) return { text: 'EXPIRED', cls: 'validity-crit' }
  const h = Math.floor(diff / 3_600_000)
  const m = Math.floor((diff % 3_600_000) / 60_000)
  const cls = h < 2 ? 'validity-crit' : h < 5 ? 'validity-warn' : 'validity-good'
  return { text: h > 0 ? `${h}h ${m}m left` : `${m}m left`, cls }
}

function ReliabilityBar({ score }) {
  return (
    <div className="reliability-bar">
      <div className="rel-bar-bg">
        <div
          className="rel-bar-fill"
          style={{
            width: `${score * 100}%`,
            background: score >= 0.85 ? 'var(--success)' : score >= 0.7 ? 'var(--warning)' : 'var(--danger)',
          }}
        />
      </div>
      <span className="rel-score">{(score * 100).toFixed(0)}%</span>
    </div>
  )
}

const EMPTY_OFFER = {
  grade_id: '',
  seller_id: '',
  seller_name: '',
  price: '',
  available_qty: '',
  location: 'Silvassa, India',
  validity_hours: '8',
  reliability_score: '0.85',
  dispatch_days: '4',
  payment_terms: 'Net 30',
}

export default function OfferBook() {
  const { offers, addOffer, removeOffer } = useTradingStore()
  const [gradeFilter, setGradeFilter] = useState('ALL')
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(EMPTY_OFFER)
  const [formErr, setFormErr] = useState('')

  const now = Date.now()
  const activeOffers = offers.filter(o => o.status === 'active' && o.validity_end_time > now)
  const filtered = gradeFilter === 'ALL' ? activeOffers : activeOffers.filter(o => o.grade_id === gradeFilter)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const gradesPresent = ['ALL', ...new Set(activeOffers.map(o => o.grade_id))]

  function handleAdd(e) {
    e.preventDefault()
    if (!form.grade_id)    return setFormErr('Select a grade')
    if (!form.seller_name) return setFormErr('Enter seller name')
    if (!form.price || Number(form.price) <= 0) return setFormErr('Enter valid price')
    if (!form.available_qty || Number(form.available_qty) <= 0) return setFormErr('Enter valid quantity')

    addOffer({
      grade_id:          form.grade_id,
      seller_id:         form.seller_id || `S-${Date.now()}`,
      seller_name:       form.seller_name,
      price:             Number(form.price),
      available_qty:     Number(form.available_qty),
      location:          form.location,
      validity_end_time: Date.now() + Number(form.validity_hours) * 3_600_000,
      reliability_score: Number(form.reliability_score),
      dispatch_days:     Number(form.dispatch_days),
      payment_terms:     form.payment_terms,
    })

    setShowModal(false)
    setForm(EMPTY_OFFER)
    setFormErr('')
  }

  return (
    <div>
      {/* Toolbar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div className="offer-filters">
          {gradesPresent.map(g => (
            <button
              key={g}
              className={`filter-btn ${gradeFilter === g ? 'active' : ''}`}
              onClick={() => setGradeFilter(g)}
            >
              {g === 'ALL' ? 'All Grades' : GRADES[g]}
            </button>
          ))}
        </div>
        <button className="submit-btn" style={{ padding: '8px 16px', fontSize: 13 }} onClick={() => setShowModal(true)}>
          ➕ Add Offer
        </button>
      </div>

      {/* Count */}
      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 14 }}>
        Showing {filtered.length} of {activeOffers.length} active offers
        {' · '}
        {filtered.reduce((s, o) => s + o.available_qty, 0)} MT total available
      </div>

      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📦</div>
          <div style={{ color: 'var(--text-secondary)' }}>No active offers for this grade</div>
          <button className="submit-btn" style={{ marginTop: 16 }} onClick={() => setShowModal(true)}>
            Add First Offer
          </button>
        </div>
      ) : (
        <div className="offers-grid">
          {filtered.map(offer => {
            const validity = validityLabel(offer.validity_end_time)
            return (
              <div key={offer.offer_id} className="offer-card">
                <div className="offer-card-header">
                  <div>
                    <div className="offer-seller">{offer.seller_name}</div>
                    <span className="badge badge-grade">{GRADES[offer.grade_id]}</span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="offer-price">Rs.{offer.price.toFixed(2)}</div>
                    <div className="offer-price-unit">/kg</div>
                  </div>
                </div>

                <div className="offer-meta">
                  <div className="offer-meta-item">
                    <strong>{offer.available_qty} MT</strong> available
                  </div>
                  <div className="offer-meta-item">
                    📍 {offer.location}
                  </div>
                  <div className="offer-meta-item">
                    🚚 {offer.dispatch_days}d dispatch
                  </div>
                  <div className="offer-meta-item">
                    💳 {offer.payment_terms}
                  </div>
                </div>

                <div className="offer-footer">
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 3 }}>Reliability</div>
                    <ReliabilityBar score={offer.reliability_score} />
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className={`validity-countdown ${validity.cls}`}>{validity.text}</div>
                    <button
                      style={{ fontSize: 11, color: 'var(--danger)', marginTop: 4 }}
                      onClick={() => removeOffer(offer.offer_id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Add Offer Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 className="modal-title" style={{ margin: 0 }}>Add Seller Offer</h2>
              <button style={{ fontSize: 20, color: 'var(--text-secondary)' }} onClick={() => setShowModal(false)}>✕</button>
            </div>

            <form onSubmit={handleAdd}>
              <div className="form-grid" style={{ gap: 14 }}>
                <div className="form-group form-full">
                  <label className="form-label">Polymer Grade *</label>
                  <select className="form-select" value={form.grade_id} onChange={e => set('grade_id', e.target.value)} required>
                    <option value="">— Select grade —</option>
                    {Object.entries(GRADES).map(([id, name]) => (
                      <option key={id} value={id}>{name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group form-full">
                  <label className="form-label">Seller / Supplier Name *</label>
                  <input
                    className="form-input"
                    placeholder="e.g. Reliance Industries"
                    value={form.seller_name}
                    onChange={e => set('seller_name', e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Price (Rs./kg) *</label>
                  <input
                    className="form-input"
                    type="number"
                    step="0.25"
                    placeholder="e.g. 142.50"
                    value={form.price}
                    onChange={e => set('price', e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Available Qty (MT) *</label>
                  <input
                    className="form-input"
                    type="number"
                    step="0.5"
                    placeholder="e.g. 25"
                    value={form.available_qty}
                    onChange={e => set('available_qty', e.target.value)}
                  />
                </div>

                <div className="form-group form-full">
                  <label className="form-label">Origin Location</label>
                  <input
                    className="form-input"
                    placeholder="e.g. Silvassa, India"
                    value={form.location}
                    onChange={e => set('location', e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Validity (Hours)</label>
                  <select className="form-select" value={form.validity_hours} onChange={e => set('validity_hours', e.target.value)}>
                    {[2, 4, 6, 8, 12, 24, 48].map(h => (
                      <option key={h} value={h}>{h} hours</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Dispatch Days</label>
                  <select className="form-select" value={form.dispatch_days} onChange={e => set('dispatch_days', e.target.value)}>
                    {[1, 2, 3, 4, 5, 6, 7].map(d => (
                      <option key={d} value={d}>{d} day{d > 1 ? 's' : ''}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Reliability Score (0–1)</label>
                  <input
                    className="form-input"
                    type="number"
                    min="0"
                    max="1"
                    step="0.05"
                    value={form.reliability_score}
                    onChange={e => set('reliability_score', e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Payment Terms</label>
                  <select className="form-select" value={form.payment_terms} onChange={e => set('payment_terms', e.target.value)}>
                    {['Advance', 'Net 7', 'Net 15', 'Net 30', 'LC'].map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              {formErr && (
                <div style={{ color: 'var(--danger)', fontSize: 13, margin: '12px 0', fontWeight: 600 }}>
                  ⚠️ {formErr}
                </div>
              )}

              <div className="form-actions" style={{ marginTop: 16 }}>
                <button type="submit" className="submit-btn">Add Offer</button>
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
