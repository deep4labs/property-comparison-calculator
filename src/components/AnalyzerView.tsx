import { useState } from 'react';
import {
  BrainCircuit,
  RefreshCw,
  AlertTriangle,
  AlertOctagon,
  ShieldAlert,
  FileDown,
  Share2,
  CheckCircle2,
  XCircle,
  Info,
  ChevronDown,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import type { Property } from '@/types';
import type {
  ComparisonReport,
  MeritDemeritItem,
  PropertyAnalysis,
  RiskScorecard,
  SourceRef,
} from '@/lib/analyzerTypes';
import { inputFromProperty, analyzeProperty, compareProperties } from '@/lib/analyzerClient';

type Mode = 'single' | 'compare';

const DISCLAIMER_HI =
  'यह AI रिपोर्ट उपलब्ध सार्वजनिक जानकारी पर आधारित प्रारंभिक रिसर्च है। यह कानूनी जाँच, टाइटल सर्च, आधिकारिक रजिस्ट्री पुष्टि या स्वतंत्र प्रॉपर्टी निरीक्षण का विकल्प नहीं है। खरीदारी से पहले संबंधित प्राधिकरण, वकील और आधिकारिक रिकॉर्ड से पुष्टि करें।';

const RISK_LABELS: Record<keyof RiskScorecard, string> = {
  locality: 'लोकलिटी जोखिम',
  legal_registry: 'कानूनी / रजिस्ट्री जोखिम',
  builder: 'बिल्डर जोखिम',
  construction_possession: 'निर्माण / पॉजेशन जोखिम',
  infrastructure: 'इन्फ्रास्ट्रक्चर जोखिम',
  investment_resale: 'निवेश / रीसेल जोखिम',
};

export default function AnalyzerView({
  properties,
  onBack,
}: {
  properties: Property[];
  onBack: () => void;
}) {
  const [mode, setMode] = useState<Mode>('single');
  const [singleId, setSingleId] = useState(properties[0]?.id ?? '');
  const [idA, setIdA] = useState(properties[0]?.id ?? '');
  const [idB, setIdB] = useState(properties[1]?.id ?? properties[0]?.id ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [analysis, setAnalysis] = useState<PropertyAnalysis | null>(null);
  const [comparison, setComparison] = useState<ComparisonReport | null>(null);

  const run = async () => {
    setLoading(true);
    setError('');
    setAnalysis(null);
    setComparison(null);
    try {
      if (mode === 'single') {
        const p = properties.find((x) => x.id === singleId);
        if (!p) throw new Error('Select a property first');
        const a = await analyzeProperty(inputFromProperty(p), 'hi');
        setAnalysis(a);
      } else {
        const pa = properties.find((x) => x.id === idA);
        const pb = properties.find((x) => x.id === idB);
        if (!pa || !pb || pa.id === pb.id) throw new Error('Select two different properties');
        const r = await compareProperties(inputFromProperty(pa), inputFromProperty(pb), 'hi');
        setComparison(r);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Analysis failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const nameOf = (id: string) => properties.find((p) => p.id === id)?.name || '(untitled)';

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6">
      <button type="button" onClick={onBack} className="no-print btn-secondary !py-2 text-sm mb-5">
        Back to Home
      </button>

      <div className="mb-6 flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-800 text-gold-400">
          <BrainCircuit size={22} />
        </span>
        <div>
          <h1 className="font-display text-2xl font-bold text-navy-900">
            Agyan360 AI Property Intelligence &amp; Risk Analyzer
          </h1>
          <p className="text-sm text-slate-500">
            लोकलिटी, रजिस्ट्री, बिल्डर और जोखिम की स्वतंत्र जाँच — आसान हिंदी में
          </p>
        </div>
      </div>

      <div className="mb-4 rounded-2xl border border-gold-300 bg-gold-50 p-4 text-sm text-gold-900">
        <p className="flex items-start gap-2">
          <Info size={18} className="mt-0.5 shrink-0" />
          {DISCLAIMER_HI}
        </p>
      </div>

      <section className="no-print card mb-6 p-5">
        <h2 className="font-display text-base font-bold text-navy-900 mb-3">What to analyze</h2>
        <div className="mb-4 flex gap-2">
          {(['single', 'compare'] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                mode === m ? 'bg-navy-800 text-gold-400' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {m === 'single' ? 'Single Property' : 'Property A vs B'}
            </button>
          ))}
        </div>

        {properties.length === 0 ? (
          <p className="rounded-xl bg-navy-50 p-4 text-sm text-navy-800">
            कोई प्रॉपर्टी जोड़ी नहीं गई है। पहले प्रॉपर्टी जोड़ें, फिर यहाँ विश्लेषण करें।
          </p>
        ) : mode === 'single' ? (
          <label className="block">
            <span className="field-label">Select Property</span>
            <select className="field-input" value={singleId} onChange={(e) => setSingleId(e.target.value)}>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {nameOf(p.id)} — {p.city || 'city not set'}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="field-label">Property A</span>
              <select className="field-input" value={idA} onChange={(e) => setIdA(e.target.value)}>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {nameOf(p.id)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="field-label">Property B</span>
              <select className="field-input" value={idB} onChange={(e) => setIdB(e.target.value)}>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {nameOf(p.id)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        <button
          type="button"
          className="btn-primary mt-4 w-full sm:w-auto"
          onClick={run}
          disabled={loading || properties.length === 0 || (mode === 'compare' && idA === idB)}
        >
          {loading ? (
            <>
              <Loader2 size={18} className="animate-spin" /> Analyzing...
            </>
          ) : (
            <>
              <BrainCircuit size={18} /> Run Analysis
            </>
          )}
        </button>
      </section>

      {loading && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-navy-100 bg-white p-5 text-sm text-navy-700 shadow-soft">
          <Loader2 size={20} className="animate-spin text-gold-600" />
          विश्लेषण चालू है... कई स्रोतों की जाँच हो रही है, इसमें थोड़ा समय लग सकता है।
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-5">
          <p className="flex items-start gap-2 text-sm text-red-800">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            {error}
          </p>
          <button type="button" onClick={run} className="btn-secondary mt-3 !py-2 text-sm">
            <RefreshCw size={15} /> Retry
          </button>
        </div>
      )}

      {analysis && <AnalysisResult a={analysis} />}
      {comparison && <ComparisonResult r={comparison} />}
    </div>
  );
}

function AnalysisResult({ a: an }: { a: PropertyAnalysis }) {
  const [shared, setShared] = useState(false);
  return (
    <section className="animate-fade-in-up">
      {an.data_basis === 'insufficient_input' && an.insufficient_data_reason && (
        <div className="mb-4 rounded-2xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-900">
          {an.insufficient_data_reason}
        </div>
      )}
      {an.data_basis === 'static_locality_knowledge' && (
        <div className="mb-4 rounded-2xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-900">
          यह सामान्य लोकलिटी जानकारी है, प्रोजेक्ट-विशिष्ट लाइव रिसर्च नहीं। हर बिंदु को स्वयं सत्यापित करें।
        </div>
      )}
      {an.data_basis === 'cached' && (
        <div className="mb-4 rounded-2xl border border-navy-100 bg-navy-50 p-4 text-sm text-navy-800">
          पिछला विश्लेषण दिखाया जा रहा है (cache)। ताज़ा जानकारी के लिए स्थानीय अधिकारी/आधिकारिक पोर्टल जाँचें।
        </div>
      )}

      <Section title="1. Executive Summary">
        <p className="text-sm text-navy-800">{an.locality_profile.summary}</p>
      </Section>

      <Section title="2. Locality Overview">
        <p className="text-sm text-navy-800">{an.locality_profile.transport}</p>
      </Section>

      <Section title="3. Demographic Analysis">
        <p className="text-sm text-navy-800">{an.locality_profile.demographics}</p>
        <p className="mt-2 text-sm text-navy-800">{an.locality_profile.employment}</p>
        <p className="mt-2 text-xs italic text-slate-500">{an.locality_profile.verified_vs_estimates_note}</p>
      </Section>

      <Section title="4. Locality Merits">
        <ItemList items={an.merits} icon="check" />
      </Section>

      <Section title="5. Locality Demerits">
        <ItemList items={an.demerits} icon="x" />
      </Section>

      <Section title="6. Registry & Legal Status">
        <RegistryBanner an={an} />
        <div className="mt-3 space-y-2 text-sm">
          <Detail label="RERA Registration" value={an.registry_legal.rera_registered === null ? 'Not verified' : an.registry_legal.rera_registered ? 'Yes (RERA-registered)' : 'No / not found'} />
          <Detail label="Land Title" value={an.registry_legal.land_title_info} />
          <Detail label="Authority Dues" value={an.registry_legal.authority_dues_info} />
          <Detail label="CC / OC" value={an.registry_legal.cc_oc_status} />
          <Detail label="Litigation" value={an.registry_legal.litigation_info} />
          {an.registry_legal.restrictions.length > 0 && (
            <div className="rounded-xl bg-red-50 p-3 text-red-800">
              <p className="font-semibold text-sm">Documented Restrictions</p>
              <ul className="mt-1 list-disc pl-5 space-y-1 text-sm">
                {an.registry_legal.restrictions.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Section>

      <Section title="7. Builder Background">
        <div className="space-y-2 text-sm">
          <Detail label="Track Record" value={an.builder_background.track_record} />
          <Detail label="Delivered Projects" value={an.builder_background.delivered_projects} />
          <Detail label="Delayed Projects" value={an.builder_background.delayed_projects} />
          <Detail label="Complaints" value={an.builder_background.complaints} />
          <Detail label="Regulatory Action" value={an.builder_background.regulatory_action} />
          <Detail label="Litigation" value={an.builder_background.litigation_info} />
          <Detail label="Occupancy" value={an.builder_background.occupancy_info} />
          <p className="rounded-xl bg-navy-50 p-3 text-xs text-navy-700">
            {an.builder_background.facts_vs_allegations_note}
          </p>
        </div>
      </Section>

      <Section title="8. Infrastructure Analysis">
        <p className="text-sm text-navy-800">{an.infrastructure}</p>
      </Section>

      <Section title="9. Risk Scorecard">
        <RiskScorecardView scores={an.risk_scores} />
        <p className="mt-3 text-sm text-navy-800">{an.overall_risk_comment}</p>
      </Section>

      {an.red_flags.length > 0 && (
        <Section title="Red Flags">
          <ul className="space-y-2">
            {an.red_flags.map((r, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-red-800">
                <AlertOctagon size={16} className="mt-0.5 shrink-0 text-red-600" />
                {r}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="10. Documents to Verify">
        <ul className="list-disc space-y-1 pl-5 text-sm text-navy-800">
          {an.documents_to_verify.map((d, i) => (
            <li key={i}>{d}</li>
          ))}
        </ul>
      </Section>

      <Section title="11. Questions to Ask the Builder">
        <ul className="list-disc space-y-1 pl-5 text-sm text-navy-800">
          {an.questions_for_builder.map((q, i) => (
            <li key={i}>{q}</li>
          ))}
        </ul>
      </Section>

      <Section title="12. Sources">
        <SourceList sources={an.sources} />
      </Section>

      <Section title="13. Final Caution & Recommendations">
        <p className="rounded-2xl border border-gold-300 bg-gold-50 p-4 text-sm text-gold-900">
          {an.final_caution}
        </p>
      </Section>

      <div className="no-print mt-6 flex flex-wrap gap-3">
        <button type="button" className="btn-primary" onClick={() => window.print()}>
          <FileDown size={18} /> Download / Print Report
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={async () => {
            const text = `Agyan360 AI Property Analysis — ${an.project_name || an.locality || an.city}\n${an.locality_profile.summary}`;
            try {
              if (navigator.share) {
                await navigator.share({ title: 'Agyan360 Analysis', text });
              } else {
                await navigator.clipboard.writeText(text);
                setShared(true);
                setTimeout(() => setShared(false), 2000);
              }
            } catch {
              /* user dismissed share */
            }
          }}
        >
          <Share2 size={18} /> {shared ? 'Copied' : 'Share'}
        </button>
      </div>
    </section>
  );
}

function ComparisonResult({ r }: { r: ComparisonReport }) {
  return (
    <section className="animate-fade-in-up">
      <Section title={`Property A vs Property B — ${r.a_name} vs ${r.b_name}`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] text-sm">
            <thead>
              <tr className="bg-navy-800 text-white">
                <th className="p-3 text-left font-display font-semibold">Comparison Factor</th>
                <th className="p-3 text-left font-display font-semibold">{r.a_name}</th>
                <th className="p-3 text-left font-display font-semibold">{r.b_name}</th>
              </tr>
            </thead>
            <tbody>
              {r.factors.map((f, i) => (
                <tr key={i} className="border-t border-slate-100">
                  <th scope="row" className="p-3 text-left font-medium text-slate-600 align-top">
                    {f.factor}
                    {f.better !== 'equal' && f.better !== 'unknown' && (
                      <span className="ml-1.5 inline-block rounded-full bg-gold-100 px-2 py-0.5 text-[10px] font-semibold text-gold-800">
                        {f.better === 'a' ? 'A better' : 'B better'}
                      </span>
                    )}
                  </th>
                  <td className="p-3 text-navy-800 align-top">{f.a}</td>
                  <td className="p-3 text-navy-800 align-top">{f.b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Analyst Verdict">
        <div className="space-y-3 text-sm text-navy-800">
          <Detail label="Better verified fundamentals" value={r.verdict.better_verified_fundamentals} />
          <Detail label="Greater legal / registry risk" value={r.verdict.greater_legal_registry_risk} />
          <Detail label="Better infrastructure" value={r.verdict.better_infrastructure} />
          <Detail label="More documented concerns" value={r.verdict.more_documented_concerns} />
        </div>
      </Section>

      {r.red_flags_a.length + r.red_flags_b.length > 0 && (
        <Section title="Red Flags">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-red-50 p-3">
              <p className="mb-1.5 font-semibold text-sm text-red-800">{r.a_name}</p>
              <ul className="list-disc space-y-1 pl-5 text-sm text-red-800">
                {r.red_flags_a.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl bg-red-50 p-3">
              <p className="mb-1.5 font-semibold text-sm text-red-800">{r.b_name}</p>
              <ul className="list-disc space-y-1 pl-5 text-sm text-red-800">
                {r.red_flags_b.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </div>
          </div>
        </Section>
      )}

      <Section title="Missing Information">
        <ul className="list-disc space-y-1 pl-5 text-sm text-navy-800">
          {r.verdict.missing_information.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ul>
      </Section>

      <Section title="Verify Before Paying Booking Amount">
        <ul className="list-disc space-y-1 pl-5 text-sm text-navy-800">
          {r.verdict.verify_before_paying.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ul>
      </Section>

      <Section title="Final Caution">
        <p className="rounded-2xl border border-gold-300 bg-gold-50 p-4 text-sm text-gold-900">
          {r.final_caution}
        </p>
      </Section>

      <div className="no-print mt-6">
        <button type="button" className="btn-primary" onClick={() => window.print()}>
          <FileDown size={18} /> Download / Print Report
        </button>
      </div>
    </section>
  );
}

function RegistryBanner({ an }: { an: PropertyAnalysis }) {
  const verified = an.registry_legal.registry_verified;
  const status = an.registry_legal.registry_status;
  const unverifiedMsg = 'Registry status requires official confirmation.';
  const needsConfirmation = !verified || status === unverifiedMsg;
  return (
    <div
      className={`flex items-start gap-2 rounded-xl p-4 text-sm ${
        needsConfirmation ? 'bg-orange-50 text-orange-900' : 'bg-emerald-50 text-emerald-900'
      }`}
    >
      {needsConfirmation ? (
        <ShieldAlert size={18} className="mt-0.5 shrink-0" />
      ) : (
        <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
      )}
      <div>
        <p className="font-semibold">Registry Status: {status}</p>
        {needsConfirmation && <p className="mt-1">{unverifiedMsg}</p>}
      </div>
    </div>
  );
}

function RiskScorecardView({ scores }: { scores: RiskScorecard }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {(Object.keys(RISK_LABELS) as (keyof RiskScorecard)[]).map((k) => {
        const s = scores[k];
        return (
          <div key={k} className="rounded-xl border border-slate-200 p-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-navy-800">{RISK_LABELS[k]}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                  s.score === null
                    ? 'bg-slate-100 text-slate-500'
                    : s.score >= 60
                      ? 'bg-red-100 text-red-700'
                      : s.score >= 30
                        ? 'bg-orange-100 text-orange-700'
                        : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                {s.score === null ? 'Insufficient Data' : `${s.score}/100`}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">Confidence: {s.confidence}</p>
            <p className="mt-1 text-xs text-slate-600">{s.reason}</p>
          </div>
        );
      })}
    </div>
  );
}

function ItemList({ items, icon }: { items: MeritDemeritItem[]; icon: 'check' | 'x' }) {
  if (items.length === 0) {
    return <p className="text-sm text-slate-500">No items returned.</p>;
  }
  return (
    <ul className="space-y-2">
      {items.map((it, i) => (
        <li key={i} className="flex items-start gap-2 text-sm text-navy-800">
          {icon === 'check' ? (
            <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600" />
          ) : (
            <XCircle size={16} className="mt-0.5 shrink-0 text-red-600" />
          )}
          <span>
            {it.point}
            <span className="block text-xs text-slate-400">
              {it.category} · {it.source} · {it.info_date || 'date not known'}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function SourceList({ sources }: { sources: SourceRef[] }) {
  if (sources.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        Information not independently verified. No live source was checked during this analysis.
      </p>
    );
  }
  return (
    <ul className="space-y-3">
      {sources.map((s, i) => (
        <li key={i} className="rounded-xl border border-slate-200 p-3 text-sm">
          <p className="font-medium text-navy-800">
            {s.source_name}
            <span
              className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                s.verification_status === 'Official record'
                  ? 'bg-emerald-100 text-emerald-700'
                  : s.verification_status === 'Media report'
                    ? 'bg-orange-100 text-orange-700'
                    : 'bg-slate-100 text-slate-600'
              }`}
            >
              {s.verification_status}
            </span>
          </p>
          <a
            href={/^https?:\/\//i.test(s.url) ? s.url : undefined}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex items-center gap-1 text-xs text-blue-600 hover:underline break-all"
          >
            {s.url} <ExternalLink size={11} />
          </a>
          <p className="mt-1 text-xs text-slate-500">
            Info date: {s.info_date || 'not known'} · Checked: {s.date_checked || 'not recorded'}
          </p>
        </li>
      ))}
    </ul>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="card mb-3 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between p-4 text-left"
      >
        <h3 className="font-display text-base font-bold text-navy-900">{title}</h3>
        <ChevronDown
          size={18}
          className={`text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      <div className={`px-4 pb-4 ${open ? '' : 'hidden print:block'}`}>{children}</div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col sm:flex-row sm:gap-2">
      <span className="text-slate-500 sm:w-52 shrink-0">{label}</span>
      <span className="font-medium text-navy-800">{value || 'Information not independently verified.'}</span>
    </div>
  );
}
