import BuyerDecisionComparison from './BuyerDecisionComparison';
import { PROFILES, type Profile, type Group } from '@/lib/buyerDecision';
import { useMemo, useState } from 'react';
import { DEMO_MODE, INTELLIGENCE_MODE } from '@/lib/demoMode';
import PropertyPassport from './PropertyPassport';
import {
  TrendingDown,
  Ruler,
  Sparkles,
  Wallet,
  Percent,
  Award,
  FileDown,
  ArrowLeft,
  RotateCcw,
  Share2,
  Scale,
  BrainCircuit,
} from 'lucide-react';
import type { Property } from '@/types';
import { formatCurrency, formatPct } from '@/lib/format';
import {
  scoreProperties,
  toSqft,
  type PriorityWeights,
  type ScoredProperty,
} from '@/lib/calculations';
import { generateReport } from '@/lib/report';

interface Props {
  properties: Property[];
  onBack: () => void;
  onReset: () => void;
  onAnalyzer: () => void;
}

const CRITERIA: { key: keyof PriorityWeights; label: string; icon: typeof Award }[] = [
  { key: 'lowestPrice', label: 'Lowest Price', icon: Wallet },
  { key: 'bestPricePerArea', label: 'Best Price per Area', icon: Percent },
  { key: 'largestArea', label: 'Largest Area', icon: Ruler },
  { key: 'bestAmenities', label: 'Best Amenities', icon: Sparkles },
  { key: 'lowestEmi', label: 'Lowest EMI', icon: TrendingDown },
  { key: 'bestRentalYield', label: 'Best Rental Yield', icon: Percent },
];

export default function ComparisonView({ properties, onBack, onReset, onAnalyzer }: Props) {
  const [weights, setWeights] = useState<PriorityWeights>({
    lowestPrice: 1,
    bestPricePerArea: 1,
    largestArea: 1,
    bestAmenities: 1,
    lowestEmi: 1,
    bestRentalYield: 1,
  });
  const [shared, setShared] = useState(false);
  const [profile,setProfile]=useState<Profile>('investment');
  const [decisionWeights,setDecisionWeights]=useState<Record<Group,number>>({...PROFILES.investment});

  const scored: ScoredProperty[] = useMemo(
    () => scoreProperties(properties, weights),
    [properties, weights]
  );

  const best = scored[0];

  const highlight = (metric: (s: ScoredProperty) => number, higherBetter: boolean) => {
    const vals = scored.map(metric);
    const target = higherBetter ? Math.max(...vals) : Math.min(...vals);
    return vals.map((v) => v === target && vals.some((x) => x !== target));
  };

  const hl = {
    lowestPrice: highlight((s) => s.metrics.totalAcquisitionCost, false),
    pricePerSqft: highlight((s) => s.metrics.pricePerSqft, false),
    largestArea: highlight((s) => toSqft(s.property.area, s.property.areaUnit), true),
    amenities: highlight((s) => s.metrics.amenityScore, true),
    emi: highlight((s) => s.metrics.monthlyEmi, false),
    yield: highlight((s) => s.metrics.rentalYieldPct, true),
  };

  const share = async () => {
    const text = `Agyan360 Property Comparison\n${scored
      .map((s, i) => `${i + 1}. ${s.property.name}: score ${Math.round(s.totalScore)}/100`)
      .join('\n')}\nBest match: ${best?.property.name ?? '—'}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Agyan360 Property Comparison', text });
      } else {
        await navigator.clipboard.writeText(text);
        setShared(true);
        setTimeout(() => setShared(false), 2000);
      }
    } catch {
      // user dismissed the share sheet
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6">
      <button type="button" onClick={onBack} className="btn-secondary !py-2 text-sm mb-5">
        <ArrowLeft size={16} /> Back to Home
      </button>
      <div className="mb-6 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-800 text-gold-400">
          <Scale size={22} />
        </span>
        <div>
          <h1 className="font-display text-2xl font-bold text-navy-900">Comparison Dashboard</h1>
          <p className="text-sm text-slate-500">{properties.length} properties compared</p>
        </div>
      </div>

      {INTELLIGENCE_MODE && <PropertyPassport properties={properties} />}
      <BuyerDecisionComparison properties={properties} profile={profile} weights={decisionWeights} onProfile={p=>{setProfile(p);setDecisionWeights({...PROFILES[p]})}} onWeight={(g,n)=>setDecisionWeights(w=>({...w,[g]:n}))} />
      {best && (
        <div className="mb-6 rounded-2xl border border-gold-300 bg-gold-50 p-5 animate-fade-in-up">
          <div className="flex items-start gap-3">
            <Award size={24} className="mt-0.5 shrink-0 text-gold-600" />
            <div>
              <p className="font-display text-lg font-bold text-navy-900">
                Basic financial comparison: {best.property.name || 'Untitled Property'}
              </p>
              <p className="mt-1 text-sm text-gold-900/80">
                Quick score {Math.round(best.totalScore)}/100 based on the six basic metrics below. This is a
                data-based comparison result only — not a legal verification or a recommendation
                that the property is safe to buy.
              </p>
            </div>
          </div>
        </div>
      )}

      <section className="card mb-6 p-5">
        <h2 className="font-display text-base font-bold text-navy-900 mb-1">Your Priorities</h2>
        <p className="mb-4 text-sm text-slate-500">
          Rate what matters to you (0 = ignore, 3 = very important). Results update instantly.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CRITERIA.map(({ key, label, icon: Icon }) => (
            <div key={key} className="rounded-xl border border-slate-200 p-3">
              <div className="mb-2 flex items-center gap-2 text-sm font-medium text-navy-800">
                <Icon size={16} className="text-gold-600" /> {label}
              </div>
              <div className="flex gap-1.5">
                {[0, 1, 2, 3].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setWeights((w) => ({ ...w, [key]: v }))}
                    className={`h-9 flex-1 rounded-lg text-sm font-semibold transition ${
                      weights[key] === v
                        ? 'bg-navy-800 text-gold-400'
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                    }`}
                    aria-label={`${label}: weight ${v}`}
                    aria-pressed={weights[key] === v}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-soft">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="bg-navy-800 text-white">
              <th className="p-3.5 text-left font-display font-semibold">Metric</th>
              {scored.map((s, i) => (
                <th key={s.property.id} className="p-3.5 text-left font-display font-semibold">
                  {s.property.name || `Property ${i + 1}`}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <Row label="Total Price" cells={scored.map((s) => formatCurrency(s.property.price, true))} />
            <Row label="Area" cells={scored.map((s) => `${s.property.area.toLocaleString('en-IN')} ${s.property.areaUnit}`)} />
            <Row
              label="Price per sq.ft."
              cells={scored.map((s) => formatCurrency(s.metrics.pricePerSqft))}
              highlights={hl.pricePerSqft}
            />
            <Row
              label="Total Acquisition Cost (est.)"
              cells={scored.map((s) => formatCurrency(s.metrics.totalAcquisitionCost, true))}
              highlights={hl.lowestPrice}
            />
            <Row
              label="Monthly EMI (est.)"
              cells={scored.map((s) => formatCurrency(s.metrics.monthlyEmi, true))}
              highlights={hl.emi}
            />
            <Row
              label="Total Interest (est.)"
              cells={scored.map((s) => formatCurrency(s.metrics.totalInterest, true))}
            />
            <Row
              label="Rental Yield (est.)"
              cells={scored.map((s) => formatPct(s.metrics.rentalYieldPct))}
              highlights={hl.yield}
            />
            <Row
              label="Amenities Score"
              cells={scored.map((s) => `${s.metrics.amenityScore}/9`)}
              highlights={hl.amenities}
            />
            <Row label="Project / Society" cells={scored.map((s) => s.property.projectName || '—')} />
            <Row label="Location" cells={scored.map((s) => s.property.locality || s.property.location || '—')} />
            <Row label="Builder / Developer" cells={scored.map((s) => s.property.builderName || '—')} />
            <Row label="Possession Status" cells={scored.map((s) => s.property.possessionStatus || '—')} />
            <Row label="RERA Registration No." cells={scored.map((s) => s.property.reraNumber || 'Not provided')} />
            <Row label="Registry Status" cells={scored.map((s) => s.property.registryStatus || 'Not verified')} />
            <Row
              label="Match Score"
              cells={scored.map((s) => `${Math.round(s.totalScore)}/100`)}
              bold
            />
          </tbody>
        </table>
      </section>

      <p className="mb-6 text-xs text-slate-500">
        Highlighted cells mark the best value in each row. EMI, taxes and all other costs are
        estimates based on the values you entered.
      </p>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className="btn-primary flex-1 sm:flex-none"
          onClick={() =>
            generateReport(
              scored,
              weights as unknown as Record<string, number>,
              best?.property,
              decisionWeights,
              profile
            )
          }
        >
          <FileDown size={18} /> Download PDF Report
        </button>
        {!DEMO_MODE && <button type="button" className="btn-secondary" onClick={share}>
          <Share2 size={18} /> {shared ? 'Copied to clipboard' : 'Share Results'}
        </button>}
        <button type="button" className="btn-secondary" onClick={onAnalyzer}>
          <BrainCircuit size={18} /> {DEMO_MODE ? 'Verification checklist' : 'AI Risk Analyzer'}
        </button>
        <button type="button" className="btn-danger" onClick={() => { if (window.confirm('Remove all saved properties?')) onReset(); }}>
          <RotateCcw size={18} /> Reset Comparison
        </button>
      </div>
    </div>
  );
}

function Row({
  label,
  cells,
  highlights,
  bold,
}: {
  label: string;
  cells: string[];
  highlights?: boolean[];
  bold?: boolean;
}) {
  return (
    <tr className="border-t border-slate-100">
      <th scope="row" className="p-3.5 text-left font-medium text-slate-500">
        {label}
      </th>
      {cells.map((c, i) => (
        <td
          key={i}
          className={`p-3.5 ${bold ? 'font-display font-bold text-navy-900' : 'text-navy-800'} ${
            highlights?.[i] ? 'bg-gold-50 font-semibold text-gold-800' : ''
          }`}
        >
          {c}
        </td>
      ))}
    </tr>
  );
}

