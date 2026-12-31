import { LEGAL_CHECKS } from '@/lib/buyerDecision';
import { ArrowLeft, ShieldCheck, ExternalLink } from 'lucide-react';
import { PHASE_ONE_LAND_SOURCES } from '@/lib/stateLandSources';

export default function DemoChecklist({ onBack }: { onBack: () => void }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <button type="button" onClick={onBack} className="btn-secondary mb-5"><ArrowLeft size={16}/> Back to Home</button>
      <section className="card p-5 sm:p-8">
        <p className="flex items-center gap-2 text-sm font-bold text-gold-700"><ShieldCheck size={18}/> Offline demonstration</p>
        <h1 className="mt-2 font-display text-2xl font-bold text-navy-900">Property verification checklist</h1>
        <p className="mt-3 text-sm text-slate-600">Live AI analysis is disabled in this demo. No property details are sent to a server; no legal, RERA or registry status has been verified.</p>
        <ol className="mt-6 list-decimal space-y-3 pl-5 text-sm text-navy-800">
          <li>Check title and ownership documents independently with a qualified professional.</li>
          <li>Verify applicable RERA registration, building approvals and completion or occupancy certificate.</li>
          <li>Confirm registry eligibility, authority dues, taxes, encumbrances and possession dates.</li>
          <li>Compare total acquisition cost, loan terms, maintenance and realistic rental assumptions.</li>
        </ol>
      </section>
      <section className="card mt-4 p-5"><h2 className="font-display text-lg font-bold text-navy-900">Papers to obtain and official checks</h2><p className="mt-2 text-sm text-slate-600">This is a checklist, not a legal clearance or litigation verdict. Verify the exact property and promoter with qualified counsel.</p><div className="mt-4 space-y-3">{LEGAL_CHECKS.map(f=><article key={f.key} className="rounded-xl border border-slate-200 p-3"><h3 className="font-semibold text-navy-900">{f.label}</h3><p className="mt-1 text-sm text-slate-600">{f.papers}</p><div className="mt-2 flex flex-wrap gap-3">{f.links.map(([label,url])=><a key={url} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-800 underline">{label}<ExternalLink size={12}/></a>)}</div></article>)}</div></section>
      <section className="card mt-4 p-5">
        <h2 className="font-display text-lg font-bold text-navy-900">Official land records portals</h2>
        <p className="mt-2 text-sm text-slate-600">These manually opened links are not an automated record search.</p>
        <ul className="mt-3 space-y-3">{PHASE_ONE_LAND_SOURCES.map(source => <li key={source.state}><a target="_blank" rel="noopener noreferrer" href={source.landRecordsUrl} className="inline-flex items-center gap-2 text-sm font-semibold text-blue-800 underline">{source.state} <ExternalLink size={14}/></a></li>)}</ul>
      </section>
    </div>
  );
}
