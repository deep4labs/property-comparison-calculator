import { useEffect, useState } from 'react';
import { Plus, Scale, Calculator, Trash2, Share2, Check, BrainCircuit } from 'lucide-react';
import { emptyProperty, type Property } from '@/types';
import { DEMO_MODE, PORTAL_MODE } from '@/lib/demoMode';
import DemoChecklist from '@/components/DemoChecklist';
import { loadProperties, saveProperties, saveImportedProperties } from '@/lib/storage';
import PropertyCard from '@/components/PropertyCard';
import PropertyForm from '@/components/PropertyForm';
import PropertyDetail from '@/components/PropertyDetail';
import ComparisonView from '@/components/ComparisonView';
import EmiCalculatorView from '@/components/EmiCalculatorView';
import AnalyzerView from '@/components/AnalyzerView';
import PropertyBackup from '@/components/PropertyBackup';

type View = 'home' | 'form' | 'detail' | 'compare' | 'emi' | 'analyzer';

const HERO_IMG =
  'https://images.pexels.com/photos/9170385/pexels-photo-9170385.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';

export default function App() {
  const [properties, setProperties] = useState<Property[]>(() => loadProperties());
  const [view, setViewState] = useState<View>('home');
  // One history entry above Home, so the phone's Back button returns to Home.
  const setView = (v: View) => {
    if (v === 'home') {
      if (window.history.state?.view) window.history.back();
    } else if (window.history.state?.view) {
      window.history.replaceState({ view: v }, '');
    } else {
      window.history.pushState({ view: v }, '');
    }
    setViewState(v);
  };
  useEffect(() => {
    const onPop = (e: PopStateEvent) => setViewState(e.state?.view ?? 'home');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const [editing, setEditing] = useState<Property | null>(null);
  const [viewing, setViewing] = useState<Property | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [shared, setShared] = useState(false);
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    saveProperties(properties);
  }, [properties]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [view]);

  const persist = (next: Property[]) => {
    setProperties(next);
    setStorageError(!saveProperties(next));
  };

  const commitImport = (next: Property[]): boolean => {
    // Do not update React state when the localStorage write fails.
    const saved = saveImportedProperties(properties, next);
    setStorageError(!saved);
    if (saved) setProperties(next);
    return saved;
  };

  const upsert = (p: Property) => {
    const index = properties.findIndex((x) => x.id === p.id);
    const next = index === -1
      ? [...properties, p]
      : properties.map((item) => item.id === p.id ? p : item);
    persist(next);
    setEditing(null);
    setView('home');
  };

  const addDemoExamples = () => {
    if (!DEMO_MODE || properties.length) return;
    const first: Property = { ...emptyProperty(), name: 'Sample Apartment A', location: 'Illustrative locality A', price: 5000000, area: 1000, bedrooms: 2, bathrooms: 2, downPayment: 1500000, monthlyRent: 18000, parking: true, facilities: ['School', 'Market / Mall'], buyerDecision:{measurements:{roadWidthM:9,employmentMin:35,transportMin:15,marketMin:5,schoolMin:8,hospitalMin:15,parkMin:10,vacancyMonths:1,monthlyOperatingCost:1800,annualOwnerCosts:10000},conditions:{water:'yes',drainage:'unknown',electricity:'yes',sewer:'yes',traffic:'no',parking:'yes',rentDemand:'yes'},rentBasis:'Fictional sample, not a real listing',measurementBasis:'Illustrative only'} };
    const second: Property = { ...emptyProperty(), name: 'Sample Apartment B', location: 'Illustrative locality B', price: 6200000, area: 1300, bedrooms: 3, bathrooms: 2, downPayment: 1800000, monthlyRent: 23000, parking: true, facilities: ['Hospital', 'Park', 'Metro / Bus'], buyerDecision:{measurements:{roadWidthM:18,employmentMin:20,transportMin:8,marketMin:12,schoolMin:15,hospitalMin:8,parkMin:5,vacancyMonths:1.5,monthlyOperatingCost:2500,annualOwnerCosts:12000},conditions:{water:'yes',drainage:'unknown',electricity:'yes',sewer:'yes',traffic:'yes',parking:'yes',rentDemand:'yes'},rentBasis:'Fictional sample, not a real listing',measurementBasis:'Illustrative only'} };
    persist([first, second]);
  };

  const remove = (id: string) => {
    persist(properties.filter((p) => p.id !== id));
  };

  const resetAll = () => {
    persist([]);
    setConfirmReset(false);
    setView('home');
  };

  const shareApp = async () => {
    const text = 'अGyan360 Property Comparison Calculator — Compare Properties. Calculate Value. Make Better Decisions.';
    try {
      if (navigator.share) {
        await navigator.share({ title: 'अGyan360', text, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(`${text} ${window.location.href}`);
        setShared(true);
        setTimeout(() => setShared(false), 2000);
      }
    } catch {
      // user dismissed the share sheet
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-body">
      <header className="no-print sticky top-0 z-30 border-b border-navy-900/20 bg-navy-800 shadow-soft">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-3.5">
          <button
            type="button"
            onClick={() => setView('home')}
            className="text-left"
            aria-label="Go to home"
          >
            <p className="font-display text-xl font-extrabold tracking-tight text-white">
              अGyan<span className="text-gold-400">360</span>
            </p>
            <p className="text-[11px] uppercase tracking-widest text-navy-200">
              Property Comparison Calculator
            </p>
          </button>
          {view === 'home' && (
            <button
              type="button"
              onClick={shareApp}
              className="rounded-lg border border-navy-600 p-2 text-navy-100 transition hover:bg-navy-700"
              aria-label="Share this app"
            >
              {shared ? <Check size={18} /> : <Share2 size={18} />}
            </button>
          )}
        </div>
      </header>

      <main>
        {DEMO_MODE && <aside className="no-print mx-auto mt-3 max-w-5xl px-4"><p className="rounded-xl border border-gold-300 bg-gold-50 p-3 text-sm text-navy-900"><strong>{PORTAL_MODE ? 'Private portal · Sample data only.' : 'Client demo · Sample data only.'}</strong> Calculations and saved samples stay in this browser. Live analysis is off. Do not enter or import confidential property details.</p></aside>}
        {storageError && (
          <div className="mx-auto mt-3 max-w-5xl px-4">
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              इस डिवाइस में बदलाव सेव नहीं हो पाए। फोन की browser storage खाली करें या private browsing बंद करके फिर प्रयास करें।
            </p>
          </div>
        )}
        {view === 'home' && (
          <HomeScreen
            properties={properties}
            onImport={commitImport}
            onDemoExamples={addDemoExamples}
            onAdd={() => {
              setEditing(null);
              setView('form');
            }}
            onEdit={(p) => {
              setEditing(p);
              setView('form');
            }}
            onDelete={remove}
            onView={(p) => {
              setViewing(p);
              setView('detail');
            }}
            onCompare={() => setView('compare')}
            onEmi={() => setView('emi')}
            onAnalyzer={() => setView('analyzer')}
            onReset={() => setConfirmReset(true)}
            confirmReset={confirmReset}
            onConfirmReset={resetAll}
            onCancelReset={() => setConfirmReset(false)}
          />
        )}
        {view === 'form' && (
          <div className="mx-auto w-full max-w-3xl px-4 py-6">
            <PropertyForm initial={editing} onSave={upsert} onCancel={() => setView('home')} />
          </div>
        )}
        {view === 'detail' && viewing && (
          <PropertyDetail property={viewing} onBack={() => setView('home')} />
        )}
        {view === 'compare' && (
          <ComparisonView
            properties={properties}
            onBack={() => setView('home')}
            onReset={resetAll}
            onAnalyzer={() => setView('analyzer')}
          />
        )}
        {view === 'emi' && <EmiCalculatorView onBack={() => setView('home')} />}
        {view === 'analyzer' && (DEMO_MODE ? <DemoChecklist onBack={() => setView('home')} /> : <AnalyzerView properties={properties} onBack={() => setView('home')} />)}
      </main>

      <footer className="no-print border-t border-slate-200 bg-white py-6 text-center">
        <p className="font-display text-sm font-bold text-navy-900">
          अGyan<span className="text-gold-600">360</span>
        </p>
        <p className="mx-auto mt-1 max-w-md px-4 text-xs text-slate-500">
          Compare Properties. Calculate Value. Make Better Decisions.
        </p>
        <p className="mx-auto mt-2 max-w-md px-4 text-[11px] text-slate-400">
          All calculations are estimates. This tool does not legally verify any property or
          recommend it as safe. Always verify documents independently.
        </p>
      </footer>
    </div>
  );
}

function HomeScreen({
  properties,
  onImport,
  onDemoExamples,
  onAdd,
  onEdit,
  onDelete,
  onView,
  onCompare,
  onEmi,
  onAnalyzer,
  onReset,
  confirmReset,
  onConfirmReset,
  onCancelReset,
}: {
  properties: Property[];
  onImport: (next: Property[]) => boolean;
  onDemoExamples: () => void;
  onAdd: () => void;
  onEdit: (p: Property) => void;
  onDelete: (id: string) => void;
  onView: (p: Property) => void;
  onCompare: () => void;
  onEmi: () => void;
  onAnalyzer: () => void;
  onReset: () => void;
  confirmReset: boolean;
  onConfirmReset: () => void;
  onCancelReset: () => void;
}) {
  const full = properties.length >= 3;
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6">
      <section className="relative overflow-hidden rounded-2xl bg-navy-800 shadow-card">
        {!DEMO_MODE && <img
          src={HERO_IMG}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-30"
          loading="lazy"
        />}
        <div className="relative bg-gradient-to-r from-navy-900/90 via-navy-800/80 to-navy-800/40 p-6 sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
            अGyan360
          </p>
          <h1 className="mt-2 max-w-md font-display text-2xl font-extrabold leading-tight text-white sm:text-4xl">
            Compare Properties. Calculate Value. Make Better Decisions.
          </h1>
          <p className="mt-3 max-w-md text-sm text-navy-100">
            Add up to 3 properties, get automatic EMI, price-per-area and rental yield estimates,
            then compare them side by side.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={onCompare} className="btn-primary" disabled={properties.length < 2}>
              <Scale size={18} /> Compare Now
            </button>
            <button
              type="button"
              onClick={onAdd}
              className="btn-secondary !border-navy-400 !bg-navy-900/60 !text-white backdrop-blur transition hover:!bg-navy-700"
              disabled={full}
            >
              <Plus size={18} /> Add Property
            </button>
            {DEMO_MODE && properties.length === 0 && <button type="button" onClick={onDemoExamples} className="btn-secondary !bg-white !text-navy-900">Load sample properties</button>}
          </div>
          {full && (
            <p className="mt-3 text-xs text-gold-300">
              Maximum of 3 properties reached. Remove one to add another.
            </p>
          )}
        </div>
      </section>

      <section className="mt-6 flex flex-col gap-3">
        <button
          type="button"
          onClick={onAnalyzer}
          className="flex w-full items-center gap-3 rounded-2xl border border-gold-300 bg-gold-50 p-4 text-left transition hover:bg-gold-100"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-800 text-gold-400">
            <BrainCircuit size={20} />
          </span>
          <span>
            <span className="block font-display text-sm font-bold text-navy-900">
              {DEMO_MODE ? 'Property verification checklist' : 'अGyan360 AI Property Intelligence & Risk Analyzer'}
            </span>
            <span className="block text-xs text-gold-900/80">
              {DEMO_MODE ? 'Offline guidance · Live analysis disabled' : 'लोकलिटी, रजिस्ट्री, बिल्डर और जोखिम की स्वतंत्र जाँच करें'}
            </span>
          </span>
        </button>
        <div className="flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={onEmi} className="btn-secondary flex-1">
            <Calculator size={18} /> Open EMI Calculator
          </button>
          {properties.length > 0 && (
            <button type="button" onClick={onReset} className="btn-secondary text-slate-500">
              <Trash2 size={16} /> Reset Comparison
            </button>
          )}
        </div>
      </section>

      {confirmReset && (
        <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">
            Remove all saved properties? This cannot be undone.
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={onConfirmReset} className="btn-danger !py-2 text-sm">
              Yes, remove all
            </button>
            <button type="button" onClick={onCancelReset} className="btn-secondary !py-2 text-sm">
              Cancel
            </button>
          </div>
        </div>
      )}

      <PropertyBackup properties={properties} onCommit={onImport} />

      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-navy-900">Your Properties</h2>
          <span className="rounded-full bg-navy-50 px-3 py-1 text-xs font-semibold text-navy-700">
            {properties.length}/3
          </span>
        </div>

        {properties.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="font-display font-semibold text-navy-900">No properties added yet</p>
            <p className="mx-auto mt-1 max-w-xs text-sm text-slate-500">
              Add your first property to start comparing prices, EMIs and rental yields.
            </p>
            <button type="button" onClick={onAdd} className="btn-primary mt-5">
              <Plus size={18} /> Add Your First Property
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {properties.map((p, i) => (
              <PropertyCard
                key={p.id}
                property={p}
                index={i}
                onEdit={onEdit}
                onDelete={onDelete}
                onView={onView}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
