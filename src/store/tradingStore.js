import { create } from 'zustand'

const now  = Date.now()
const hrs  = h => h * 3_600_000

// ─── Seed Data ────────────────────────────────────────────────────────────────

const SEED_OFFERS = [
  {
    offer_id: 'O001', grade_id: 'PP_HOMO',
    seller_id: 'S001', seller_name: 'Reliance Industries',
    price: 142.50, available_qty: 20, location: 'Silvassa, India',
    validity_end_time: now + hrs(8),
    reliability_score: 0.95, dispatch_days: 4,
    payment_terms: 'Net 30', status: 'active',
  },
  {
    offer_id: 'O002', grade_id: 'PP_HOMO',
    seller_id: 'S002', seller_name: 'IOCL Polymers (Haldia)',
    price: 141.00, available_qty: 15, location: 'Haldia, India',
    validity_end_time: now + hrs(6),
    reliability_score: 0.88, dispatch_days: 5,
    payment_terms: 'Net 15', status: 'active',
  },
  {
    offer_id: 'O003', grade_id: 'PP_HOMO',
    seller_id: 'S003', seller_name: 'Supreme Petrochem',
    price: 143.00, available_qty: 10, location: 'Mumbai, India',
    validity_end_time: now + hrs(12),
    reliability_score: 0.82, dispatch_days: 6,
    payment_terms: 'Advance', status: 'active',
  },
  {
    offer_id: 'O004', grade_id: 'HDPE',
    seller_id: 'S001', seller_name: 'Reliance Industries',
    price: 135.00, available_qty: 25, location: 'Silvassa, India',
    validity_end_time: now + hrs(10),
    reliability_score: 0.95, dispatch_days: 4,
    payment_terms: 'Net 30', status: 'active',
  },
  {
    offer_id: 'O005', grade_id: 'HDPE',
    seller_id: 'S004', seller_name: 'Nepal Trading Co.',
    price: 136.50, available_qty: 8, location: 'Birgunj, Nepal',
    validity_end_time: now + hrs(4),
    reliability_score: 0.75, dispatch_days: 1,
    payment_terms: 'Advance', status: 'active',
  },
  {
    offer_id: 'O006', grade_id: 'LDPE',
    seller_id: 'S002', seller_name: 'IOCL Polymers (Haldia)',
    price: 148.00, available_qty: 18, location: 'Haldia, India',
    validity_end_time: now + hrs(8),
    reliability_score: 0.88, dispatch_days: 5,
    payment_terms: 'Net 15', status: 'active',
  },
  {
    offer_id: 'O007', grade_id: 'PVC',
    seller_id: 'S005', seller_name: 'Kolkata Polymers Ltd.',
    price: 88.00, available_qty: 30, location: 'Kolkata, India',
    validity_end_time: now + hrs(6),
    reliability_score: 0.70, dispatch_days: 5,
    payment_terms: 'Advance', status: 'active',
  },
  {
    offer_id: 'O008', grade_id: 'LLDPE',
    seller_id: 'S001', seller_name: 'Reliance Industries',
    price: 138.00, available_qty: 15, location: 'Silvassa, India',
    validity_end_time: now + hrs(9),
    reliability_score: 0.95, dispatch_days: 4,
    payment_terms: 'Net 30', status: 'active',
  },
  {
    offer_id: 'O009', grade_id: 'ABS',
    seller_id: 'S003', seller_name: 'Supreme Petrochem',
    price: 185.00, available_qty: 5, location: 'Mumbai, India',
    validity_end_time: now + hrs(24),
    reliability_score: 0.82, dispatch_days: 7,
    payment_terms: 'Advance', status: 'active',
  },
  {
    offer_id: 'O010', grade_id: 'PP_COPO',
    seller_id: 'S002', seller_name: 'IOCL Polymers (Haldia)',
    price: 147.00, available_qty: 12, location: 'Haldia, India',
    validity_end_time: now + hrs(7),
    reliability_score: 0.88, dispatch_days: 5,
    payment_terms: 'Net 15', status: 'active',
  },
]

const SEED_BUYERS = [
  { id: 'B001', name: 'Himalayan Plastics Pvt. Ltd.',  location: 'Kathmandu',  creditTier: 'premium',   phone: '+977-1-4567890' },
  { id: 'B002', name: 'Nepal Containers Industry',     location: 'Birgunj',    creditTier: 'standard',  phone: '+977-51-123456' },
  { id: 'B003', name: 'Pokhara Polymer Works',         location: 'Pokhara',    creditTier: 'standard',  phone: '+977-61-234567' },
  { id: 'B004', name: 'Terai Plastics Pvt. Ltd.',      location: 'Butwal',     creditTier: 'cash_only', phone: '+977-71-345678' },
  { id: 'B005', name: 'Biratnagar Packaging Co.',      location: 'Biratnagar', creditTier: 'standard',  phone: '+977-21-456789' },
]

const SEED_DEMANDS = [
  {
    demand_id: 'D001',
    buyer_id: 'B001', buyer_name: 'Himalayan Plastics Pvt. Ltd.',
    grade_id: 'PP_HOMO', required_qty: 30,
    max_acceptable_price: 152, urgency_level: 'high',
    delivery_location: 'Kathmandu', source: 'phone',
    mediator: 'Rajesh Kumar', status: 'pending',
    created_at: now - 1_800_000,
    notes: 'Urgent — production line waiting',
  },
  {
    demand_id: 'D002',
    buyer_id: 'B002', buyer_name: 'Nepal Containers Industry',
    grade_id: 'HDPE', required_qty: 20,
    max_acceptable_price: null, urgency_level: 'medium',
    delivery_location: 'Birgunj', source: 'app',
    mediator: null, status: 'pending',
    created_at: now - 3_600_000,
    notes: '',
  },
]

const SEED_TRADES = [
  {
    trade_id: 'T001', demand_id: 'D-H001',
    buyer_name: 'Himalayan Plastics Pvt. Ltd.', grade: 'PP_HOMO',
    qty: 20, buy_price: 140.50, sell_price: 145.80, margin_pct: 3.77,
    status: 'completed', created_at: now - 86_400_000,
    supply_stack: [{ seller_name: 'Reliance Industries', allocated_qty: 20, price: 140.50 }],
  },
  {
    trade_id: 'T002', demand_id: 'D-H002',
    buyer_name: 'Nepal Containers Industry', grade: 'HDPE',
    qty: 15, buy_price: 134.00, sell_price: 139.20, margin_pct: 3.88,
    status: 'completed', created_at: now - 172_800_000,
    supply_stack: [{ seller_name: 'Reliance Industries', allocated_qty: 15, price: 134.00 }],
  },
  {
    trade_id: 'T003', demand_id: 'D-H003',
    buyer_name: 'Pokhara Polymer Works', grade: 'LDPE',
    qty: 10, buy_price: 147.00, sell_price: 152.50, margin_pct: 3.74,
    status: 'active', created_at: now - 7_200_000,
    supply_stack: [{ seller_name: 'IOCL Polymers (Haldia)', allocated_qty: 10, price: 147.00 }],
  },
]

// Existing seller exposure (NPR) — seed with partial load
const SEED_EXPOSURES = {
  S001: 1_200_000,
  S002:   800_000,
  S003:   300_000,
}

// ─── Store ────────────────────────────────────────────────────────────────────

const useTradingStore = create((set, get) => ({
  offers:          SEED_OFFERS,
  demands:         SEED_DEMANDS,
  buyers:          SEED_BUYERS,
  trades:          SEED_TRADES,
  activeQuote:     null,
  sellerExposures: SEED_EXPOSURES,

  addOffer(offer) {
    set(s => ({
      offers: [...s.offers, {
        ...offer,
        offer_id: `O-${Date.now()}`,
        status: 'active',
      }],
    }))
  },

  removeOffer(offerId) {
    set(s => ({ offers: s.offers.filter(o => o.offer_id !== offerId) }))
  },

  addDemand(demand) {
    set(s => ({
      demands: [...s.demands, {
        ...demand,
        demand_id: `D-${Date.now()}`,
        status: 'pending',
        created_at: Date.now(),
      }],
    }))
  },

  updateDemandStatus(demandId, status) {
    set(s => ({
      demands: s.demands.map(d => d.demand_id === demandId ? { ...d, status } : d),
    }))
  },

  setActiveQuote(quote) {
    set({ activeQuote: quote })
  },

  clearQuote() {
    set({ activeQuote: null })
  },

  confirmTrade(quote) {
    const state = get()

    const trade = {
      trade_id:    `T-${Date.now()}`,
      demand_id:   quote.demand.demand_id,
      buyer_name:  quote.demand.buyer_name,
      grade:       quote.demand.grade_id,
      qty:         quote.supplyStack.total_allocated,
      buy_price:   parseFloat(quote.IRP),
      sell_price:  quote.pricing.sellPrice,
      margin_pct:  quote.pricing.marginPct,
      trade_value: quote.pricing.tradeValue,
      gross_profit:quote.pricing.grossProfit,
      status:      'active',
      supply_stack: quote.supplyStack.stack,
      created_at:  Date.now(),
    }

    // Deduct allocated qty from offers
    const updatedOffers = state.offers.map(offer => {
      const item = quote.supplyStack.stack.find(s => s.offer_id === offer.offer_id)
      return item
        ? { ...offer, available_qty: offer.available_qty - item.allocated_qty }
        : offer
    })

    // Update seller exposures
    const updatedExposures = { ...state.sellerExposures }
    for (const item of quote.supplyStack.stack) {
      updatedExposures[item.seller_id] =
        (updatedExposures[item.seller_id] || 0) + item.price * item.allocated_qty * 1000
    }

    // Mark demand as matched
    const updatedDemands = state.demands.map(d =>
      d.demand_id === quote.demand.demand_id ? { ...d, status: 'matched' } : d
    )

    set({
      trades:          [trade, ...state.trades],
      offers:          updatedOffers,
      demands:         updatedDemands,
      sellerExposures: updatedExposures,
      activeQuote:     null,
    })

    return trade
  },
}))

export default useTradingStore
