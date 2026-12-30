import { useMemo, useState } from 'react';
import { Calculator, Info } from 'lucide-react';
import { calculateEmi, isValidEmiInput } from '@/lib/calculations';
import { formatCurrency, formatPct } from '@/lib/format';

export default function EmiCalculatorView({ onBack }: { onBack: () => void }) {
  const [amount, setAmount] = useState('2500000');
  const [rate, setRate] = useState('8.5');
  const [tenure, setTenure] = useState('20');

  const result = useMemo(() => {
    if (!amount.trim() || !rate.trim() || !tenure.trim()) return null;
    const loan = Number(amount);
    const annualRate = Number(rate);
    const years = Number(tenure);
    if (!isValidEmiInput(loan, annualRate, years)) return null;
    const calculated = calculateEmi(loan, annualRate, years);
    if (!calculated.months) return null;
    return { ...calculated, loan };
  }, [amount, rate, tenure]);

  const principalPct = result && result.totalRepayment > 0 ? (result.loan / result.totalRepayment) * 100 : 0;
  const interestPct = result && result.totalRepayment > 0 ? 100 - principalPct : 0;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <button type="button" onClick={onBack} className="btn-secondary !py-2 text-sm mb-5">
        Back to Home
      </button>
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-800 text-gold-400">
          <Calculator size={22} />
        </span>
        <div>
          <h1 className="font-display text-2xl font-bold text-navy-900">EMI Calculator</h1>
          <p className="text-sm text-slate-500">Estimate your monthly loan repayment</p>
        </div>
      </div>

      <div className="card p-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="field-label" htmlFor="emi-amount">Loan Amount (₹)</label>
            <input
              id="emi-amount"
              type="number"
              inputMode="decimal"
              min="0"
              className="field-input"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="emi-rate">Annual Interest Rate (%)</label>
            <input
              id="emi-rate"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.05"
              className="field-input"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="emi-tenure">Tenure (years)</label>
            <input
              id="emi-tenure"
              type="number"
              inputMode="decimal"
              min="0"
              className="field-input"
              value={tenure}
              onChange={(e) => setTenure(e.target.value)}
            />
          </div>
        </div>
      </div>

      {result ? (
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="card p-5">
          <p className="text-sm text-slate-500">Monthly EMI</p>
          <p className="font-display text-3xl font-extrabold text-navy-900">
            {formatCurrency(result.emi)}
          </p>
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Principal</span>
              <span className="font-semibold">{formatCurrency(result.loan)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Total interest payable</span>
              <span className="font-semibold">{formatCurrency(result.totalInterest)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2">
              <span className="text-slate-500">Total repayment</span>
              <span className="font-display font-bold text-navy-900">
                {formatCurrency(result.totalRepayment)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Number of payments</span>
              <span className="font-semibold">{result.months}</span>
            </div>
          </div>
        </div>

        <div className="card flex flex-col items-center justify-center p-5">
          <p className="mb-3 text-sm font-medium text-slate-500">Principal vs Interest</p>
          <svg viewBox="0 0 120 120" className="h-44 w-44" role="img" aria-label="Principal versus interest chart">
            <circle cx="60" cy="60" r="45" fill="none" stroke="#dce4f0" strokeWidth="18" />
            <circle
              cx="60"
              cy="60"
              r="45"
              fill="none"
              stroke="#14284B"
              strokeWidth="18"
              strokeDasharray={`${(principalPct / 100) * 283} 283`}
              strokeLinecap="butt"
              transform="rotate(-90 60 60)"
            />
            <text x="60" y="56" textAnchor="middle" className="fill-navy-900" style={{ fontSize: 14, fontWeight: 700 }}>
              {formatPct(principalPct)}
            </text>
            <text x="60" y="70" textAnchor="middle" style={{ fontSize: 8, fill: '#64748b' }}>
              principal
            </text>
          </svg>
          <div className="mt-3 flex gap-5 text-sm">
            <span className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-navy-800" /> Principal {formatPct(principalPct)}
            </span>
            <span className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-navy-100" /> Interest {formatPct(interestPct)}
            </span>
          </div>
        </div>
      </div>

      ) : (
        <p role="status" className="mt-5 rounded-xl bg-gold-50 p-4 text-sm text-gold-900">
          Enter a valid loan amount and non-negative interest rate, with a positive tenure
          of at least one payment month, to calculate EMI.
        </p>
      )}

      <div className="mt-4 flex items-start gap-2 rounded-xl bg-gold-50 p-4 text-sm text-gold-900">
        <Info size={18} className="mt-0.5 shrink-0" />
        <p>
          EMI and interest figures are estimates only. Actual values depend on your lender's
          rate, processing fees, prepayments and reducing-balance method.
        </p>
      </div>
    </div>
  );
}
