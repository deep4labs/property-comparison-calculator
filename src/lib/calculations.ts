import type { AreaUnit, Property } from '@/types';

const SQFT_PER_SQYD = 9;
const SQFT_PER_SQM = 10.7639;

export function toSqft(area: number, unit: AreaUnit): number {
  if (unit === 'sq.yd.') return area * SQFT_PER_SQYD;
  if (unit === 'sq.m.') return area * SQFT_PER_SQM;
  return area;
}

export function areaLabel(p: Property): string {
  return `${p.area.toLocaleString('en-IN')} ${p.areaUnit}`;
}

export interface PropertyMetrics {
  pricePerSqft: number;
  totalAcquisitionCost: number;
  registrationAmt: number;
  stampDutyAmt: number;
  loanAmount: number;
  monthlyEmi: number;
  totalInterest: number;
  totalRepayment: number;
  monthlyRent: number;
  annualRentalIncome: number;
  rentalYieldPct: number;
  amenityScore: number;
}

export function computeMetrics(p: Property): PropertyMetrics {
  const sqft = toSqft(p.area, p.areaUnit);
  const pricePerSqft = sqft > 0 ? p.price / sqft : 0;
  const registrationAmt = (p.price * p.registrationPct) / 100;
  const stampDutyAmt = (p.price * p.stampDutyPct) / 100;
  const totalAcquisitionCost = p.price + registrationAmt + stampDutyAmt + p.brokerage + p.otherExpenses;
  const down = Math.min(Math.max(p.downPayment, 0), p.price);
  const loanAmount = Math.max(p.price - down, 0);
  const emi = calculateEmi(loanAmount, p.interestRate, p.tenureYears);
  const monthlyEmi = emi.emi;
  const totalInterest = emi.totalInterest;
  const totalRepayment = loanAmount + totalInterest;
  const monthlyRent = p.monthlyRent;
  const annualRentalIncome = monthlyRent * 12;
  const rentalYieldPct = p.price > 0 ? (annualRentalIncome / p.price) * 100 : 0;
  const amenityScore = p.facilities.length + (p.parking ? 1 : 0);
  return {
    pricePerSqft,
    totalAcquisitionCost,
    registrationAmt,
    stampDutyAmt,
    loanAmount,
    monthlyEmi,
    totalInterest,
    totalRepayment,
    monthlyRent,
    annualRentalIncome,
    rentalYieldPct,
    amenityScore,
  };
}

export function isValidEmiInput(loanAmount: number, annualRatePct: number, tenureYears: number): boolean {
  const months = Math.round(tenureYears * 12);
  return Number.isFinite(loanAmount) && loanAmount >= 0 &&
    Number.isFinite(annualRatePct) && annualRatePct >= 0 &&
    Number.isFinite(tenureYears) && tenureYears > 0 &&
    Number.isSafeInteger(months) && months >= 1;
}

export function calculateEmi(loanAmount: number, annualRatePct: number, tenureYears: number) {
  if (!isValidEmiInput(loanAmount, annualRatePct, tenureYears)) {
    return { emi: 0, totalInterest: 0, totalRepayment: 0, months: 0 };
  }
  const months = Math.round(tenureYears * 12);
  const r = annualRatePct / 12 / 100;
  // Algebraically equivalent reducing-balance formula; avoids overflow from (1+r)^months.
  const emi = loanAmount === 0 ? 0 : r === 0 ? loanAmount / months :
    (loanAmount * r) / -Math.expm1(-months * Math.log1p(r));
  const totalRepayment = emi * months;
  if (!Number.isFinite(emi) || !Number.isFinite(totalRepayment)) {
    return { emi: 0, totalInterest: 0, totalRepayment: 0, months: 0 };
  }
  return { emi, totalInterest: Math.max(0, totalRepayment - loanAmount), totalRepayment, months };
}

export interface LoanPayment {
  month: number;
  principal: number;
  interest: number;
  balance: number;
}

export function amortizationSchedule(
  loanAmount: number,
  annualRatePct: number,
  tenureYears: number
): LoanPayment[] {
  const { emi, months } = calculateEmi(loanAmount, annualRatePct, tenureYears);
  const schedule: LoanPayment[] = [];
  let balance = loanAmount;
  const r = annualRatePct / 12 / 100;
  for (let m = 1; m <= months; m++) {
    const interest = balance * r;
    let principal = emi - interest;
    if (m === months || principal > balance) principal = balance;
    balance = Math.max(balance - principal, 0);
    schedule.push({ month: m, principal, interest, balance });
  }
  return schedule;
}

export interface PriorityWeights {
  lowestPrice: number;
  bestPricePerArea: number;
  largestArea: number;
  bestAmenities: number;
  lowestEmi: number;
  bestRentalYield: number;
}

export const DEFAULT_PRIORITY: PriorityWeights = {
  lowestPrice: 1,
  bestPricePerArea: 1,
  largestArea: 1,
  bestAmenities: 1,
  lowestEmi: 1,
  bestRentalYield: 1,
};

export interface ScoredProperty {
  property: Property;
  metrics: PropertyMetrics;
  totalScore: number;
  wins: string[];
}

// Higher raw value = better for largestArea, bestAmenities, bestRentalYield.
const HIGHER_IS_BETTER = new Set(['largestArea', 'bestAmenities', 'bestRentalYield']);

export function scoreProperties(
  properties: Property[],
  weights: PriorityWeights
): ScoredProperty[] {
  if (properties.length === 0) return [];
  const metricsList = properties.map((p) => computeMetrics(p));
  const criteria: { key: keyof PriorityWeights; values: number[] }[] = [
    { key: 'lowestPrice', values: metricsList.map((m) => m.totalAcquisitionCost) },
    { key: 'bestPricePerArea', values: metricsList.map((m) => m.pricePerSqft) },
    { key: 'largestArea', values: properties.map((p) => toSqft(p.area, p.areaUnit)) },
    { key: 'bestAmenities', values: metricsList.map((m) => m.amenityScore) },
    { key: 'lowestEmi', values: metricsList.map((m) => m.monthlyEmi) },
    { key: 'bestRentalYield', values: metricsList.map((m) => m.rentalYieldPct) },
  ];

  const scores: number[][] = properties.map(() => []);
  criteria.forEach(({ key, values }) => {
    const active = weights[key] > 0;
    let best: number[];
    if (!active) {
      best = values.map(() => 0);
    } else {
      const min = Math.min(...values);
      const max = Math.max(...values);
      best = values.map((v) => {
        if (HIGHER_IS_BETTER.has(key)) return max > 0 ? (v / max) * 100 : 0;
        return v > 0 ? (min / v) * 100 : 100;
      });
    }
    best.forEach((s, i) => {
      scores[i][keyToIndex(key)] = s;
    });
  });

  const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0) || 1;
  return properties.map((property, i) => {
    let totalScore = 0;
    criteria.forEach(({ key }) => {
      totalScore += (scores[i][keyToIndex(key)] * weights[key]) / totalWeight;
    });
    const wins = criteria
      .filter(({ key }) => {
        if (weights[key] <= 0) return false;
        const vals = criteria.find((c) => c.key === key)!.values;
        const best = HIGHER_IS_BETTER.has(key) ? Math.max(...vals) : Math.min(...vals);
        return vals[i] === best && vals.some((v) => v !== best);
      })
      .map(({ key }) => key);
    return { property, metrics: metricsList[i], totalScore, wins };
  }).sort((a, b) => b.totalScore - a.totalScore);
}

function keyToIndex(key: keyof PriorityWeights): number {
  const keys = Object.keys(DEFAULT_PRIORITY) as (keyof PriorityWeights)[];
  return keys.indexOf(key);
}
