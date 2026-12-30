import { ArrowLeft, MapPin, BedDouble, Bath, Car, Ruler, StickyNote, Building2 } from 'lucide-react';
import type { Property } from '@/types';
import { DEMO_MODE } from '@/lib/demoMode';
import { formatCurrency, formatPct } from '@/lib/format';
import { areaLabel, computeMetrics } from '@/lib/calculations';

export default function PropertyDetail({ property: p, onBack }: { property: Property; onBack: () => void }) {
  const m = computeMetrics(p);
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <button type="button" onClick={onBack} className="btn-secondary !py-2 text-sm mb-5">
        <ArrowLeft size={16} /> Back to Home
      </button>

      {!DEMO_MODE && p.imageUrls[0] ? (
        <img
          src={p.imageUrls[0]}
          alt={p.name || 'Property'}
          className="mb-5 h-56 w-full rounded-2xl object-cover shadow-card"
        />
      ) : (
        <div className="mb-5 flex h-40 w-full items-center justify-center rounded-2xl bg-navy-50 text-navy-300">
          <Building2 size={44} strokeWidth={1.5} />
        </div>
      )}

      <h1 className="font-display text-2xl font-bold text-navy-900">{p.name || 'Untitled Property'}</h1>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
        <MapPin size={15} className="text-gold-600" /> {p.location || 'Location not set'}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon={<Ruler size={16} />} label="Area" value={areaLabel(p)} />
        <Stat icon={<Building2 size={16} />} label="Type" value={p.type} />
        {p.type !== 'Plot' && (
          <>
            <Stat icon={<BedDouble size={16} />} label="Bedrooms" value={String(p.bedrooms)} />
            <Stat icon={<Bath size={16} />} label="Bathrooms" value={String(p.bathrooms)} />
          </>
        )}
        <Stat icon={<Car size={16} />} label="Parking" value={p.parking ? 'Yes' : 'No'} />
        <Stat label="Floor" value={p.floor ? `${p.floor} of ${p.totalFloors || '—'}` : '—'} />
        <Stat label="Age" value={`${p.ageYears} yrs`} />
        <Stat label="Road Width" value={p.roadWidth || '—'} />
      </div>

      <div className="card mt-5 p-5">
        <h2 className="font-display text-base font-bold text-navy-900 mb-3">Cost Summary (estimates)</h2>
        <dl className="space-y-2 text-sm">
          <Line label="Total Price" value={formatCurrency(p.price)} />
          <Line label="Price per sq.ft." value={formatCurrency(m.pricePerSqft)} />
          <Line label={`Registration (${p.registrationPct}%)`} value={formatCurrency(m.registrationAmt)} />
          <Line label={`Stamp Duty (${p.stampDutyPct}%)`} value={formatCurrency(m.stampDutyAmt)} />
          <Line label="Brokerage" value={formatCurrency(p.brokerage)} />
          <Line label="Other Expenses" value={formatCurrency(p.otherExpenses)} />
          <Line label="Total Acquisition Cost" value={formatCurrency(m.totalAcquisitionCost)} bold />
        </dl>
      </div>

      <div className="card mt-4 p-5">
        <h2 className="font-display text-base font-bold text-navy-900 mb-3">Loan & Rental (estimates)</h2>
        <dl className="space-y-2 text-sm">
          <Line label="Down Payment" value={formatCurrency(p.downPayment)} />
          <Line label="Loan Amount" value={formatCurrency(m.loanAmount)} />
          <Line label={`Monthly EMI (${p.interestRate}%, ${p.tenureYears} yrs)`} value={formatCurrency(m.monthlyEmi)} />
          <Line label="Total Interest Payable" value={formatCurrency(m.totalInterest)} />
          <Line label="Monthly Rental Income" value={formatCurrency(m.monthlyRent)} />
          <Line label="Annual Rental Yield" value={formatPct(m.rentalYieldPct)} />
        </dl>
        <p className="mt-3 text-xs text-slate-500">
          EMI, taxes and other costs are estimates based on your inputs, not exact figures.
        </p>
      </div>

      {(p.facilities.length > 0 || p.address || p.notes) && (
        <div className="card mt-4 p-5">
          <h2 className="font-display text-base font-bold text-navy-900 mb-3">More Details</h2>
          {p.address && (
            <p className="mb-3 text-sm text-slate-600">
              <span className="font-medium text-navy-800">Address:</span> {p.address}
            </p>
          )}
          {p.facilities.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-2">
              {p.facilities.map((f) => (
                <span key={f} className="rounded-full bg-navy-50 px-3 py-1 text-xs font-medium text-navy-700">
                  {f}
                </span>
              ))}
            </div>
          )}
          {p.notes && (
            <p className="flex items-start gap-2 rounded-xl bg-gold-50 p-3 text-sm text-gold-900">
              <StickyNote size={16} className="mt-0.5 shrink-0" /> {p.notes}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function Stat({ icon, label, value }: { icon?: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <p className="flex items-center gap-1.5 text-xs text-slate-500">
        {icon && <span className="text-gold-600">{icon}</span>} {label}
      </p>
      <p className="mt-0.5 font-display font-bold text-navy-900">{value}</p>
    </div>
  );
}

function Line({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between ${bold ? 'border-t border-slate-200 pt-2' : ''}`}>
      <dt className="text-slate-500">{label}</dt>
      <dd className={bold ? 'font-display font-bold text-navy-900' : 'font-semibold text-navy-800'}>
        {value}
      </dd>
    </div>
  );
}
