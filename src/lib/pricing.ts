export type BillingCycle = 'monthly' | 'annual' | 'one-time' | 'unknown';

export interface PricingInput {
  price: number;
  cycle: BillingCycle;
  trafficGb: number | null;
  multiplier?: number;
  discountRate?: number | null;
  annualRefreshCount?: number | null;
}

export interface PricingMetrics {
  originalPrice: number;
  discountedPrice: number | null;
  monthlyEquivalent: number | null;
  discountedMonthlyEquivalent: number | null;
  effectiveTrafficGb: number | null;
  costPerGb: number | null;
  discountedCostPerGb: number | null;
  effectiveCostPerGb: number | null;
}

function isValidPositive(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val > 0;
}

export function roundTo(val: number, decimals = 3): number {
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

export function calculatePlanPricing(input: PricingInput): PricingMetrics {
  const price = isValidPositive(input.price) ? input.price : 0;
  const multiplier = isValidPositive(input.multiplier) ? input.multiplier : 1;
  const hasDiscount = isValidPositive(input.discountRate) && input.discountRate < 1;

  const discountedPrice = hasDiscount ? roundTo(price * (input.discountRate as number), 2) : null;

  let monthlyEquivalent: number | null = null;
  let discountedMonthlyEquivalent: number | null = null;
  if (input.cycle === 'monthly' && price > 0) {
    monthlyEquivalent = roundTo(price, 2);
    discountedMonthlyEquivalent = discountedPrice !== null ? roundTo(discountedPrice, 2) : null;
  } else if (input.cycle === 'annual' && price > 0) {
    monthlyEquivalent = roundTo(price / 12, 2);
    discountedMonthlyEquivalent = discountedPrice !== null ? roundTo(discountedPrice / 12, 2) : null;
  }

  let totalTrafficGb: number | null = null;
  if (isValidPositive(input.trafficGb)) {
    if (input.cycle === 'annual') {
      const refreshes = isValidPositive(input.annualRefreshCount) ? input.annualRefreshCount : 12;
      totalTrafficGb = input.trafficGb * refreshes;
    } else if (input.cycle === 'monthly' || input.cycle === 'one-time') {
      totalTrafficGb = input.trafficGb;
    } else {
      totalTrafficGb = null;
    }
  }

  const effectiveTrafficGb = totalTrafficGb !== null ? roundTo(totalTrafficGb / multiplier, 2) : null;

  const canRankUnitPrice =
    price > 0 &&
    totalTrafficGb !== null &&
    totalTrafficGb > 0 &&
    input.cycle !== 'unknown';

  const costPerGb = canRankUnitPrice ? roundTo(price / (totalTrafficGb as number), 3) : null;
  const discountedCostPerGb =
    canRankUnitPrice && discountedPrice !== null
      ? roundTo(discountedPrice / (totalTrafficGb as number), 3)
      : null;
  const effectiveCostPerGb =
    canRankUnitPrice && effectiveTrafficGb !== null && effectiveTrafficGb > 0
      ? roundTo(price / effectiveTrafficGb, 3)
      : null;

  return {
    originalPrice: price,
    discountedPrice,
    monthlyEquivalent,
    discountedMonthlyEquivalent,
    effectiveTrafficGb,
    costPerGb,
    discountedCostPerGb,
    effectiveCostPerGb,
  };
}

export function calculateBandwidthSpeedMBps(bandwidthMbps: number): number | null {
  if (!isValidPositive(bandwidthMbps)) return null;
  return roundTo(bandwidthMbps / 8, 3);
}

export function calculateDownloadSeconds(fileSizeGb: number, bandwidthMbps: number): number | null {
  if (!isValidPositive(fileSizeGb) || !isValidPositive(bandwidthMbps)) return null;
  // Decimal units: 1 GB = 1000 MB, 1 Mbps = 0.125 MB/s -> 1000 / 0.125 = 8000 Mb per GB
  const speedMBps = bandwidthMbps / 8;
  const totalMB = fileSizeGb * 1000;
  return roundTo(totalMB / speedMBps, 1);
}

export function formatCurrency(amount: number | null, decimals = 2): string {
  if (amount === null || !Number.isFinite(amount)) return '待确认';
  return `¥${amount.toFixed(decimals)}`;
}

export function formatUnitCost(cost: number | null): string {
  if (cost === null || !Number.isFinite(cost)) return '—';
  return `¥${cost.toFixed(3)}/GB`;
}
