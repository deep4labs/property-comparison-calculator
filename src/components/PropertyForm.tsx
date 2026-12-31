import BuyerDecisionForm from './BuyerDecisionForm';
import { decisionOf, validateDecision } from '@/lib/buyerDecision';
import { useState } from 'react';
import { DEMO_MODE } from '@/lib/demoMode';
import { X, ImagePlus, Trash2 } from 'lucide-react';
import {
  AREA_UNITS,
  FACILITY_OPTIONS,
  FOCUS_CITIES,
  POSSESSION_STATUSES,
  PROPERTY_TYPES,
  REGISTRY_STATUSES,
  emptyProperty,
  type AreaUnit,
  type PossessionStatus,
  type Property,
  type PropertyType,
  type RegistryStatus,
} from '@/types';

interface Props {
  initial: Property | null;
  onSave: (p: Property) => void;
  onCancel: () => void;
}

export default function PropertyForm({ initial, onSave, onCancel }: Props) {
  const [form, setForm] = useState<Property>(() => {
    const defaults = emptyProperty();
    if (!initial) return defaults;
    const location = initial.location || initial.locality || initial.address || '';
    return {
      ...defaults,
      ...initial,
      location,
      city: initial.city || '',
      locality: initial.locality || location,
      projectName: initial.projectName || initial.name || '',
      builderName: initial.builderName || '',
      facilities: Array.isArray(initial.facilities) ? initial.facilities : [],
      imageUrls: Array.isArray(initial.imageUrls) ? initial.imageUrls : [],
    };
  });
  const [imageUrl, setImageUrl] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = <K extends keyof Property>(key: K, value: Property[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const toggleFacility = (label: string) => {
    setForm((f) => ({
      ...f,
      facilities: f.facilities.includes(label)
        ? f.facilities.filter((x) => x !== label)
        : [...f.facilities, label],
    }));
  };

  const addImageUrl = () => {
    const url = imageUrl.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) {
      setErrors((e) => ({ ...e, imageUrls: 'Image link must start with http:// or https://' }));
      return;
    }
    setErrors((e) => ({ ...e, imageUrls: '' }));
    setForm((f) => ({ ...f, imageUrls: [...f.imageUrls, url] }));
    setImageUrl('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = 'Property name is required';
    if (!form.location.trim()) errs.location = 'Location is required';
    if (!form.price || form.price <= 0) errs.price = 'Enter a valid total price';
    if (!form.area || form.area <= 0) errs.area = 'Enter a valid area';
    try { validateDecision(form.buyerDecision); } catch { errs.buyerDecision = 'Check buyer decision fields and review dates.'; }
    if (form.downPayment > form.price)
      errs.downPayment = 'Down payment cannot exceed the total price';
    if (form.price > form.downPayment) {
      if (form.interestRate <= 0) errs.interestRate = 'Enter the interest rate';
      if (form.tenureYears <= 0) errs.tenureYears = 'Enter the loan tenure';
    }
    setErrors(errs);
    if (Object.keys(errs).length > 0) window.scrollTo({ top: 0, behavior: 'smooth' });
    if (Object.keys(errs).length > 0) return;
    onSave(form);
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="mb-5 flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-navy-900">
          {initial ? 'Edit Property' : 'Add Property'}
        </h1>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          aria-label="Cancel and go back"
        >
          <X size={20} />
        </button>
      </div>

      <fieldset className="card mb-4 p-5">
        <legend className="px-1 font-display text-sm font-bold uppercase tracking-wide text-gold-700">
          Basic Details
        </legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Property Name" error={errors.name} required>
            <input
              className="field-input"
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              placeholder="e.g. Sunrise Apartment 4B"
            />
          </Field>
          <Field label="Property Type">
            <select
              className="field-input"
              value={form.type}
              onChange={(e) => set('type', e.target.value as PropertyType)}
            >
              {PROPERTY_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
          <Field label="Location" error={errors.location} required>
            <input
              className="field-input"
              value={form.location}
              onChange={(e) => set('location', e.target.value)}
              placeholder="e.g. Whitefield, Bangalore"
            />
          </Field>
          <Field label="Complete Address">
            <input
              className="field-input"
              value={form.address}
              onChange={(e) => set('address', e.target.value)}
              placeholder="Street, city, PIN code"
            />
          </Field>
        </div>
      </fieldset>

      <fieldset className="card mb-4 p-5">
        <legend className="px-1 font-display text-sm font-bold uppercase tracking-wide text-gold-700">
          Price & Area
        </legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Total Price (₹)" error={errors.price} required>
            <NumberInput
              type="number"
              inputMode="decimal"
              min="0"
              className="field-input"
              value={form.price}
              onValue={(v) => set('price', v)}
              placeholder="e.g. 6500000"
            />
          </Field>
          <Field label="Area" error={errors.area} required>
            <div className="flex gap-2">
              <NumberInput
                type="number"
                inputMode="decimal"
                min="0"
                className="field-input"
                value={form.area}
              onValue={(v) => set('area', v)}
                placeholder="e.g. 1200"
              />
              <select
                className="field-input !w-32"
                value={form.areaUnit}
                onChange={(e) => set('areaUnit', e.target.value as AreaUnit)}
                aria-label="Area unit"
              >
                {AREA_UNITS.map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            </div>
          </Field>
        </div>
      </fieldset>

      <fieldset className="card mb-4 p-5">
        <legend className="px-1 font-display text-sm font-bold uppercase tracking-wide text-gold-700">
          Configuration
        </legend>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Bedrooms">
            <NumberInput
              type="number"
              inputMode="numeric"
              min="0"
              className="field-input"
              value={form.bedrooms}
              onValue={(v) => set('bedrooms', v)}
            />
          </Field>
          <Field label="Bathrooms">
            <NumberInput
              type="number"
              inputMode="numeric"
              min="0"
              className="field-input"
              value={form.bathrooms}
              onValue={(v) => set('bathrooms', v)}
            />
          </Field>
          <Field label="Floor (e.g. 3 or G)">
            <input
              className="field-input"
              value={form.floor}
              onChange={(e) => set('floor', e.target.value)}
              placeholder="e.g. 3"
            />
          </Field>
          <Field label="Total Floors">
            <NumberInput
              type="number"
              inputMode="numeric"
              min="0"
              className="field-input"
              value={form.totalFloors}
              onValue={(v) => set('totalFloors', v)}
            />
          </Field>
          <Field label="Property Age (years)">
            <NumberInput
              type="number"
              inputMode="numeric"
              min="0"
              className="field-input"
              value={form.ageYears}
              onValue={(v) => set('ageYears', v)}
            />
          </Field>
          <Field label="Road Width">
            <input
              className="field-input"
              value={form.roadWidth}
              onChange={(e) => set('roadWidth', e.target.value)}
              placeholder="e.g. 30 ft"
            />
          </Field>
        </div>
        <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-xl bg-navy-50/70 p-3.5">
          <input
            type="checkbox"
            className="h-5 w-5 accent-gold-600"
            checked={form.parking}
            onChange={(e) => set('parking', e.target.checked)}
          />
          <span className="text-sm font-medium text-navy-800">Parking available</span>
        </label>
      </fieldset>

      <fieldset className="card mb-4 p-5">
        <legend className="px-1 font-display text-sm font-bold uppercase tracking-wide text-gold-700">
          Nearby Facilities
        </legend>
        <div className="flex flex-wrap gap-2">
          {FACILITY_OPTIONS.map((f) => {
            const active = form.facilities.includes(f.label);
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => toggleFacility(f.label)}
                className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                  active
                    ? 'border-gold-500 bg-gold-500 text-navy-950'
                    : 'border-slate-300 bg-white text-slate-600 hover:border-gold-400'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <BuyerDecisionForm value={decisionOf(form)} onChange={v=>set('buyerDecision',v)} />
      {errors.buyerDecision && <p role="alert" className="text-red-700">{errors.buyerDecision}</p>}
      <fieldset className="card mb-4 p-5">
        <legend className="px-1 font-display text-sm font-bold uppercase tracking-wide text-gold-700">
          Financing & Costs
        </legend>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Down Payment (₹)" error={errors.downPayment}>
            <NumberInput
              type="number"
              inputMode="decimal"
              min="0"
              className="field-input"
              value={form.downPayment}
              onValue={(v) => set('downPayment', v)}
            />
          </Field>
          <Field label="Interest Rate (% p.a.)" error={errors.interestRate}>
            <NumberInput
              type="number"
              inputMode="decimal"
              min="0"
              step="0.05"
              className="field-input"
              value={form.interestRate}
              onValue={(v) => set('interestRate', v)}
            />
          </Field>
          <Field label="Loan Tenure (years)" error={errors.tenureYears}>
            <NumberInput
              type="number"
              inputMode="decimal"
              min="0"
              className="field-input"
              value={form.tenureYears}
              onValue={(v) => set('tenureYears', v)}
            />
          </Field>
          <Field label="Registration Charges (%)">
            <NumberInput
              type="number"
              inputMode="decimal"
              min="0"
              step="0.1"
              className="field-input"
              value={form.registrationPct}
              onValue={(v) => set('registrationPct', v)}
            />
          </Field>
          <Field label="Stamp Duty (%)">
            <NumberInput
              type="number"
              inputMode="decimal"
              min="0"
              step="0.1"
              className="field-input"
              value={form.stampDutyPct}
              onValue={(v) => set('stampDutyPct', v)}
            />
          </Field>
          <Field label="Brokerage (₹)">
            <NumberInput
              type="number"
              inputMode="decimal"
              min="0"
              className="field-input"
              value={form.brokerage}
              onValue={(v) => set('brokerage', v)}
            />
          </Field>
          <Field label="Other Expenses (₹)">
            <NumberInput
              type="number"
              inputMode="decimal"
              min="0"
              className="field-input"
              value={form.otherExpenses}
              onValue={(v) => set('otherExpenses', v)}
            />
          </Field>
          <Field label="Expected Monthly Rent (₹)">
            <NumberInput
              type="number"
              inputMode="decimal"
              min="0"
              className="field-input"
              value={form.monthlyRent}
              onValue={(v) => set('monthlyRent', v)}
            />
          </Field>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          EMI, taxes and other costs shown anywhere in the app are estimates based on these inputs.
        </p>
      </fieldset>

      <fieldset className="card mb-4 p-5">
        <legend className="px-1 font-display text-sm font-bold uppercase tracking-wide text-gold-700">
          AI Analyzer Details (optional)
        </legend>
        <p className="mb-4 text-xs text-slate-500">
          Adding these unlocks the AI Property Intelligence &amp; Risk Analyzer. Reuses price, area and type above.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="City">
            <input
              className="field-input"
              list="agyan-focus-cities"
              value={form.city}
              onChange={(e) => set('city', e.target.value)}
              placeholder="e.g. Greater Noida"
            />
            <datalist id="agyan-focus-cities">
              {FOCUS_CITIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Field>
          <Field label="Sector / Locality">
            <input
              className="field-input"
              value={form.locality}
              onChange={(e) => set('locality', e.target.value)}
              placeholder="e.g. Sector 1 / Sector Chi V"
            />
          </Field>
          <Field label="Project / Society Name">
            <input
              className="field-input"
              value={form.projectName}
              onChange={(e) => set('projectName', e.target.value)}
              placeholder="e.g. ATS Pristine"
            />
          </Field>
          <Field label="Builder / Developer Name">
            <input
              className="field-input"
              value={form.builderName}
              onChange={(e) => set('builderName', e.target.value)}
              placeholder="e.g. ATS Infrastructure"
            />
          </Field>
          <Field label="Possession Status">
            <select
              className="field-input"
              value={form.possessionStatus}
              onChange={(e) => set('possessionStatus', e.target.value as PossessionStatus)}
            >
              {POSSESSION_STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <Field label="RERA Registration No. (if available)">
            <input
              className="field-input"
              value={form.reraNumber}
              onChange={(e) => set('reraNumber', e.target.value)}
              placeholder="e.g. UPRERAPRJ123456"
            />
          </Field>
          <Field label="Registry Status (if known)">
            <select
              className="field-input"
              value={form.registryStatus}
              onChange={(e) => set('registryStatus', e.target.value as RegistryStatus)}
            >
              {REGISTRY_STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <Field label="Google Maps Link (optional)">
            <input
              className="field-input"
              value={form.mapsLink}
              onChange={(e) => set('mapsLink', e.target.value)}
              placeholder="https://maps.app.goo.gl/..."
            />
          </Field>
        </div>
      </fieldset>

      <fieldset className="card mb-4 p-5">
        <legend className="px-1 font-display text-sm font-bold uppercase tracking-wide text-gold-700">
          Images & Notes
        </legend>
        {DEMO_MODE ? <p className="text-sm text-slate-600">External images are disabled in the client demo. Use fictitious notes only.</p> : <><div className="flex gap-2">
          <input
            className="field-input"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="Paste an image link (https://...)"
          />
          <button type="button" onClick={addImageUrl} className="btn-secondary shrink-0">
            <ImagePlus size={18} /> Add
          </button>
        </div>
        {errors.imageUrls && <p className="mt-1.5 text-sm text-red-600">{errors.imageUrls}</p>}
        {form.imageUrls.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {form.imageUrls.map((url, i) => (
              <div key={url + i} className="relative">
                <img src={url} alt="" className="h-16 w-24 rounded-lg object-cover" />
                <button
                  type="button"
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      imageUrls: f.imageUrls.filter((_, j) => j !== i),
                    }))
                  }
                  className="absolute -right-1.5 -top-1.5 rounded-full bg-navy-900 p-1 text-white shadow"
                  aria-label="Remove image"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        )}
        </>}
        <div className="mt-4">
          <Field label="Additional Notes">
            <textarea
              className="field-input min-h-24"
              value={form.notes}
              onChange={(e) => set('notes', e.target.value)}
              placeholder="Any other observations about this property"
            />
          </Field>
        </div>
      </fieldset>

      <div className="sticky bottom-4 z-10 flex gap-3">
        <button type="submit" className="btn-primary flex-1 shadow-lg">
          {initial ? 'Save Changes' : 'Add Property'}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary shadow-lg bg-white">
          Cancel
        </button>
      </div>
    </form>
  );
}

// Keeps the typed text, so values such as 0.5 can be entered.
function NumberInput({ value, onValue, ...props }: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value'> & { value: number; onValue: (v: number) => void }) {
  const [text, setText] = useState(value ? String(value) : '');
  return (
    <input
      {...props}
      value={text}
      onChange={(e) => {
        const n = parseFloat(e.target.value);
        if (n < 0) return;
        setText(e.target.value);
        onValue(isNaN(n) ? 0 : n);
      }}
    />
  );
}

function Field({
  label,
  error,
  required,
  children,
}: {
  label: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="field-label">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </label>
      {children}
      {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
    </div>
  );
}
