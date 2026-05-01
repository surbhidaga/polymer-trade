// ─── Grade & Location Constants ───────────────────────────────────────────────

export const GRADES = {
  PP_HOMO: 'PP Homopolymer',
  PP_COPO: 'PP Copolymer',
  HDPE: 'HDPE',
  LDPE: 'LDPE',
  LLDPE: 'LLDPE',
  PVC: 'PVC',
  ABS: 'ABS',
  PET: 'PET',
}

export const LOCATIONS = [
  'Kathmandu', 'Birgunj', 'Biratnagar',
  'Butwal', 'Pokhara', 'Bhairahawa', 'Hetauda',
]

// Scoring weights per urgency level
export const URGENCY_PROFILES = {
  high:   { label: 'High / Urgent',   priceW: 0.30, reliabilityW: 0.30, speedW: 0.40, baseSpread: 6.0 },
  medium: { label: 'Medium / Normal',  priceW: 0.50, reliabilityW: 0.30, speedW: 0.20, baseSpread: 4.0 },
  low:    { label: 'Low / Flexible',   priceW: 0.60, reliabilityW: 0.30, speedW: 0.10, baseSpread: 2.5 },
}

export const RISK_CONFIG = {
  maxSellerExposureNPR: 5_000_000,   // NPR 50 lakhs per seller
  minSpreadPct: 0.5,
  maxSpreadPct: 15,
  creditLimits: {
    premium:   10_000_000,
    standard:   2_000_000,
    cash_only:          0,
  },
}

// ─── Step 1: Filter ────────────────────────────────────────────────────────────

export function getValidOffers(allOffers, gradeId) {
  const now = Date.now()
  return allOffers.filter(o =>
    o.grade_id === gradeId &&
    o.available_qty > 0 &&
    o.validity_end_time > now &&
    o.status === 'active'
  )
}

// ─── Step 2: Score & Rank ─────────────────────────────────────────────────────

export function scoreOffer(offer, urgencyLevel) {
  const { priceW, reliabilityW, speedW } = URGENCY_PROFILES[urgencyLevel]

  // Lower price = higher score; assumes NPR 70–250/kg range
  const priceNorm = Math.max(0, Math.min(1, 1 - (offer.price - 70) / 180))

  // Reliability directly 0–1
  const relNorm = offer.reliability_score

  // dispatch_days 1–7 → 1.0–0.14
  const speedNorm = Math.max(0.1, 1 - (offer.dispatch_days - 1) / 7)

  return priceW * priceNorm + reliabilityW * relNorm + speedW * speedNorm
}

export function rankOffers(validOffers, urgencyLevel) {
  return validOffers
    .map(o => ({ ...o, matchScore: scoreOffer(o, urgencyLevel) }))
    .sort((a, b) => b.matchScore - a.matchScore)
}

// ─── Step 3: Build Supply Stack ───────────────────────────────────────────────

export function buildSupplyStack(rankedOffers, requiredQty) {
  const stack = []
  let remaining = requiredQty

  for (const offer of rankedOffers) {
    if (remaining <= 0) break
    const allocated = Math.min(offer.available_qty, remaining)
    stack.push({
      offer_id:      offer.offer_id,
      seller_id:     offer.seller_id,
      seller_name:   offer.seller_name,
      grade_id:      offer.grade_id,
      price:         offer.price,
      allocated_qty: allocated,
      is_partial:    allocated < offer.available_qty,
      matchScore:    offer.matchScore,
      dispatch_days: offer.dispatch_days,
      payment_terms: offer.payment_terms,
      validity_end_time: offer.validity_end_time,
      location:      offer.location,
    })
    remaining -= allocated
  }

  return {
    stack,
    total_allocated: requiredQty - remaining,
    unfilled_qty:    remaining,
    is_fulfilled:    remaining <= 0,
  }
}

// ─── Step 4: IRP ──────────────────────────────────────────────────────────────

export function calculateIRP(supplyStack) {
  if (!supplyStack.stack.length) return 0
  const totalValue = supplyStack.stack.reduce(
    (sum, s) => sum + s.price * s.allocated_qty, 0
  )
  return totalValue / supplyStack.total_allocated
}

// ─── Step 5: Pricing ──────────────────────────────────────────────────────────

export function calculatePricing(demand, supplyStack, IRP) {
  const { baseSpread } = URGENCY_PROFILES[demand.urgency_level]
  const sellerCount    = supplyStack.stack.length

  // Multi-seller complexity premium (NPR/kg)
  const complexityPremium = sellerCount > 1 ? 0.5 * (sellerCount - 1) : 0

  // Volatility buffer: tighter validity = larger buffer
  const minValidity    = Math.min(...supplyStack.stack.map(s => s.validity_end_time))
  const hoursLeft      = (minValidity - Date.now()) / 3_600_000
  const volatilityBuf  = hoursLeft < 4 ? 2.0 : hoursLeft < 8 ? 1.0 : 0.5

  const totalSpread = baseSpread + complexityPremium + volatilityBuf
  const sellPrice   = IRP + totalSpread
  const marginPct   = (totalSpread / IRP) * 100

  // qty is in MT; prices in NPR/kg → ×1000
  const qtyKg       = supplyStack.total_allocated * 1000
  const tradeValue  = sellPrice * qtyKg
  const grossProfit = totalSpread * qtyKg

  return {
    IRP,
    baseSpread,
    complexityPremium,
    volatilityBuf,
    totalSpread,
    sellPrice,
    marginPct,
    tradeValue,
    grossProfit,
    validUntil: minValidity,
    hoursLeft,
  }
}

// ─── Step 6: Risk Checks ──────────────────────────────────────────────────────

export function runRiskChecks(demand, supplyStack, pricing, buyerProfile, sellerExposures) {
  const checks = []

  // 6a — Seller exposure limits
  for (const item of supplyStack.stack) {
    const current    = sellerExposures[item.seller_id] || 0
    const after      = current + item.price * item.allocated_qty * 1000
    const overLimit  = after > RISK_CONFIG.maxSellerExposureNPR
    checks.push({
      id:       `EXP_${item.seller_id}`,
      label:    `${item.seller_name} Exposure`,
      icon:     overLimit ? '🚫' : '✅',
      severity: overLimit ? 'high' : 'ok',
      passed:   !overLimit,
      message:  `NPR ${(after / 100_000).toFixed(1)}L of ${(RISK_CONFIG.maxSellerExposureNPR / 100_000).toFixed(0)}L limit`,
    })
  }

  // 6b — Minimum spread
  const belowMin = pricing.marginPct < RISK_CONFIG.minSpreadPct
  checks.push({
    id:       'MIN_SPREAD',
    label:    'Minimum Spread',
    icon:     belowMin ? '🚫' : '✅',
    severity: belowMin ? 'high' : 'ok',
    passed:   !belowMin,
    message:  `Margin ${pricing.marginPct.toFixed(2)}% vs min ${RISK_CONFIG.minSpreadPct}%`,
  })

  // 6c — Spread sanity (flag unusually wide spreads)
  if (pricing.marginPct > RISK_CONFIG.maxSpreadPct) {
    checks.push({
      id: 'MAX_SPREAD', label: 'Spread Sanity', icon: '⚠️',
      severity: 'warn', passed: false,
      message: `Margin ${pricing.marginPct.toFixed(2)}% seems high — verify before quoting`,
    })
  }

  // 6d — Buyer credit
  if (buyerProfile) {
    const limit = RISK_CONFIG.creditLimits[buyerProfile.creditTier] ?? 0
    const over  = pricing.tradeValue > limit
    if (buyerProfile.creditTier === 'cash_only') {
      checks.push({
        id: 'CREDIT', label: 'Buyer Credit', icon: '⚠️',
        severity: 'warn', passed: false,
        message: 'Cash-only buyer — require 100% advance before dispatch',
      })
    } else if (over) {
      checks.push({
        id: 'CREDIT', label: 'Buyer Credit', icon: '⚠️',
        severity: 'warn', passed: false,
        message: `Trade NPR ${(pricing.tradeValue / 100_000).toFixed(1)}L exceeds ${buyerProfile.creditTier} limit NPR ${(limit / 100_000).toFixed(0)}L`,
      })
    } else {
      checks.push({
        id: 'CREDIT', label: 'Buyer Credit', icon: '✅',
        severity: 'ok', passed: true,
        message: `Within ${buyerProfile.creditTier} credit limit`,
      })
    }
  }

  // 6e — Buyer price ceiling
  if (demand.max_acceptable_price) {
    const over = pricing.sellPrice > demand.max_acceptable_price
    checks.push({
      id: 'PRICE_CAP', label: 'Buyer Price Ceiling', icon: over ? '⚠️' : '✅',
      severity: over ? 'warn' : 'ok', passed: !over,
      message: over
        ? `Quote Rs.${pricing.sellPrice.toFixed(2)} exceeds buyer max Rs.${demand.max_acceptable_price}`
        : `Quote within buyer max Rs.${demand.max_acceptable_price}`,
    })
  }

  const blockers = checks.filter(c => c.severity === 'high' && !c.passed)
  const warnings = checks.filter(c => c.severity === 'warn')

  return {
    checks,
    approved:        blockers.length === 0,
    needsReview:     warnings.length > 0,
    blockers,
    warnings,
  }
}

// ─── Main Engine Entry Point ──────────────────────────────────────────────────

export function runMatchingEngine(demand, allOffers, buyerProfile = null, sellerExposures = {}) {
  const steps = []

  // Step 1
  const validOffers = getValidOffers(allOffers, demand.grade_id)
  steps.push({
    step: 1, title: 'Filter Seller Offers',
    result: validOffers.length > 0 ? 'pass' : 'fail',
    detail: validOffers.length > 0
      ? `${validOffers.length} active offer(s) found for ${GRADES[demand.grade_id]}`
      : `No active offers for ${GRADES[demand.grade_id]} — manual sourcing required`,
    data: validOffers,
  })
  if (validOffers.length === 0) return { status: 'NO_SUPPLY', steps }

  // Step 2
  const ranked = rankOffers(validOffers, demand.urgency_level)
  const profile = URGENCY_PROFILES[demand.urgency_level]
  steps.push({
    step: 2, title: 'Score & Rank Offers',
    result: 'pass',
    detail: `Scored by Price ${profile.priceW * 100}% / Reliability ${profile.reliabilityW * 100}% / Speed ${profile.speedW * 100}%`,
    data: ranked,
  })

  // Step 3
  const stack = buildSupplyStack(ranked, demand.required_qty)
  steps.push({
    step: 3, title: 'Build Supply Stack',
    result: stack.is_fulfilled ? 'pass' : 'warn',
    detail: stack.is_fulfilled
      ? `${demand.required_qty} MT fully covered across ${stack.stack.length} seller(s)`
      : `Partial: ${stack.total_allocated} MT of ${demand.required_qty} MT available`,
    data: stack,
  })
  if (stack.total_allocated === 0) return { status: 'NO_SUPPLY', steps }

  // Step 4
  const IRP = calculateIRP(stack)
  steps.push({
    step: 4, title: 'Calculate IRP (Internal Reference Price)',
    result: 'pass',
    detail: `Weighted avg buy price = Rs. ${IRP.toFixed(2)}/kg`,
    data: { IRP, formula: stack.stack.map(s => `(${s.allocated_qty}×${s.price})`).join(' + ') + ` / ${stack.total_allocated}` },
  })

  // Step 5
  const pricing = calculatePricing({ ...demand, required_qty: stack.total_allocated }, stack, IRP)
  steps.push({
    step: 5, title: 'Apply Spread & Price Lock',
    result: 'pass',
    detail: `Sell price Rs. ${pricing.sellPrice.toFixed(2)}/kg  |  Margin ${pricing.marginPct.toFixed(2)}%  |  Gross profit Rs. ${(pricing.grossProfit / 1000).toFixed(1)}K`,
    data: pricing,
  })

  // Step 6
  const risk = runRiskChecks({ ...demand, required_qty: stack.total_allocated }, stack, pricing, buyerProfile, sellerExposures)
  steps.push({
    step: 6, title: 'Risk Controls',
    result: risk.approved ? (risk.needsReview ? 'warn' : 'pass') : 'fail',
    detail: risk.approved
      ? (risk.needsReview ? `${risk.warnings.length} warning(s) — ops review recommended` : 'All checks passed')
      : `${risk.blockers.length} blocker(s) — trade requires manual approval`,
    data: risk,
  })

  const status = !stack.is_fulfilled
    ? 'PARTIAL_FILL'
    : !risk.approved
    ? 'BLOCKED'
    : risk.needsReview
    ? 'NEEDS_REVIEW'
    : 'READY_TO_QUOTE'

  return {
    status,
    steps,
    demand,
    supplyStack: stack,
    IRP,
    pricing,
    risk,
    quoteId:     `Q-${Date.now().toString(36).toUpperCase()}`,
    generatedAt: Date.now(),
  }
}
