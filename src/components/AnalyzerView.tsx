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
import { PHASE_ONE_LAND_SOURCES } from '@/lib/stateLandSources';

type Mode = 'single' | 'compare';

function speechText(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (Array.isArray(value)) return value.map(speechText).filter(Boolean).join('. ');
  if (value && typeof value === 'object') return Object.values(value as Record<string, unknown>).map(speechText).filter(Boolean).join('. ');
  return '';
}


function comparisonSpeechText(report: ComparisonReport, language: 'hi' | 'en'): string {
  const isHindi = language === 'hi';
  const parts: string[] = [];
  parts.push(isHindi
    ? `नमस्कार। अब हम ${report.a_name} और ${report.b_name} की तुलना क्रम से सुनेंगे। पहले हर बिंदु पर पहली प्रॉपर्टी, फिर दूसरी प्रॉपर्टी की जानकारी बताएँगे।`
    : `Let's compare ${report.a_name} and ${report.b_name} step by step. For each point, I'll describe the first property, then the second.`);
  report.factors.forEach((factor, index) => {
    parts.push(isHindi
      ? `बिंदु ${index + 1}। ${factor.factor}। पहले ${report.a_name}। ${factor.a}। अब ${report.b_name}। ${factor.b}। ${factor.better === 'a' ? `इस बिंदु पर ${report.a_name} बेहतर दिखता है।` : factor.better === 'b' ? `इस बिंदु पर ${report.b_name} बेहतर दिखता है।` : factor.better === 'equal' ? 'दोनों लगभग समान हैं।' : 'इस बिंदु पर स्पष्ट निष्कर्ष के लिए पर्याप्त जानकारी नहीं है।'}`
      : `Point ${index + 1}: ${factor.factor}. First, ${report.a_name}: ${factor.a}. Next, ${report.b_name}: ${factor.b}. ${factor.better === 'a' ? `${report.a_name} appears better on this point.` : factor.better === 'b' ? `${report.b_name} appears better on this point.` : factor.better === 'equal' ? 'They appear similar on this point.' : 'There is not enough information for a clear conclusion on this point.'}`);
  });
  parts.push(isHindi ? 'अब विश्लेषक की समग्र राय सुनिए।' : 'Now, the analyst’s overall view.');
  parts.push(isHindi ? `बेहतर सत्यापित बुनियादी स्थिति: ${report.verdict.better_verified_fundamentals}` : `Better verified fundamentals: ${report.verdict.better_verified_fundamentals}`);
  parts.push(isHindi ? `कानूनी और रजिस्ट्री जोखिम: ${report.verdict.greater_legal_registry_risk}` : `Legal and registry risk: ${report.verdict.greater_legal_registry_risk}`);
  parts.push(isHindi ? `बुनियादी सुविधाएँ: ${report.verdict.better_infrastructure}` : `Infrastructure: ${report.verdict.better_infrastructure}`);
  parts.push(isHindi ? `दर्ज चिंताएँ: ${report.verdict.more_documented_concerns}` : `Documented concerns: ${report.verdict.more_documented_concerns}`);
  if (report.red_flags_a.length) parts.push(isHindi ? `${report.a_name} के खतरे के संकेत: ${report.red_flags_a.join('। ')}` : `Red flags for ${report.a_name}: ${report.red_flags_a.join('. ')}`);
  if (report.red_flags_b.length) parts.push(isHindi ? `${report.b_name} के खतरे के संकेत: ${report.red_flags_b.join('। ')}` : `Red flags for ${report.b_name}: ${report.red_flags_b.join('. ')}`);
  if (report.verdict.missing_information.length) parts.push(isHindi ? `अभी उपलब्ध नहीं जानकारी: ${report.verdict.missing_information.join('। ')}` : `Missing information: ${report.verdict.missing_information.join('. ')}`);
  if (report.verdict.verify_before_paying.length) parts.push(isHindi ? `बुकिंग या भुगतान से पहले ये जाँचें: ${report.verdict.verify_before_paying.join('। ')}` : `Verify these before booking or payment: ${report.verdict.verify_before_paying.join('. ')}`);
  parts.push(isHindi ? `अंतिम सावधानी: ${report.final_caution}` : `Final caution: ${report.final_caution}`);
  return parts.join(' ');
}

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
  const [language, setLanguage] = useState<'hi' | 'en'>('hi');
  const [singleId, setSingleId] = useState(properties[0]?.id ?? '');
  const [idA, setIdA] = useState(properties[0]?.id ?? '');
  const [idB, setIdB] = useState(properties[1]?.id ?? properties[0]?.id ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [analysis, setAnalysis] = useState<PropertyAnalysis | null>(null);
  const [comparison, setComparison] = useState<ComparisonReport | null>(null);
  const [landState, setLandState] = useState(PHASE_ONE_LAND_SOURCES[0].state);
  const selectedLandSource = PHASE_ONE_LAND_SOURCES.find((item) => item.state === landState) || PHASE_ONE_LAND_SOURCES[0];

  const run = async () => {
    setLoading(true);
    setError('');
    setAnalysis(null);
    setComparison(null);
    try {
      if (mode === 'single') {
        const p = properties.find((x) => x.id === singleId);
        if (!p) throw new Error('पहले एक प्रॉपर्टी चुनें');
        const a = await analyzeProperty(inputFromProperty(p), language);
        setAnalysis(a);
      } else {
        const pa = properties.find((x) => x.id === idA);
        const pb = properties.find((x) => x.id === idB);
        if (!pa || !pb || pa.id === pb.id) throw new Error('दो अलग-अलग प्रॉपर्टी चुनें');
        const r = await compareProperties(inputFromProperty(pa), inputFromProperty(pb), language);
        setComparison(r);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'विश्लेषण नहीं हो पाया। कृपया दोबारा प्रयास करें।');
    } finally {
      setLoading(false);
    }
  };

  const nameOf = (id: string) => properties.find((p) => p.id === id)?.name || '(untitled)';

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6">
      <button type="button" onClick={onBack} className="no-print btn-secondary !py-2 text-sm mb-5">
        होम पर वापस जाएँ
      </button>

      <div className="mb-6 flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-800 text-gold-400">
          <BrainCircuit size={22} />
        </span>
        <div>
          <h1 className="font-display text-2xl font-bold text-navy-900">
            {language === 'en' ? 'अGyan360 AI Property Intelligence & Risk Analyzer' : 'अGyan360 AI प्रॉपर्टी इंटेलिजेंस और जोखिम विश्लेषक'}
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

      <section className="card mb-6 p-5">
        <h2 className="font-display text-base font-bold text-navy-900">भारत में सरकारी भूमि रिकॉर्ड / Official Land Records</h2>
        <p className="mt-1 text-xs text-slate-600">पहला चरण: UP, Haryana, Delhi, Rajasthan और Bihar। राज्य चुनकर सरकारी पोर्टल खोलें। यह पोर्टल लिंक है, ऑटोमैटिक रिकॉर्ड सत्यापन नहीं।</p>
        <label className="mt-3 block"><span className="field-label">राज्य चुनें / Select state</span>
          <select className="field-input" value={landState} onChange={(e) => setLandState(e.target.value)}>
            {PHASE_ONE_LAND_SOURCES.map((item) => <option key={item.state} value={item.state}>{item.state}</option>)}
          </select>
        </label>
        <div className="mt-3 rounded-xl bg-navy-50 p-3 text-sm">
          <p className="font-semibold text-navy-900">{selectedLandSource.portalName}</p>
          <p className="mt-1 text-xs text-slate-600">{selectedLandSource.note}</p>
          <div className="mt-2 flex flex-wrap gap-3">
            <a className="font-semibold text-blue-700 underline" href={selectedLandSource.landRecordsUrl} target="_blank" rel="noopener noreferrer">भूमि रिकॉर्ड पोर्टल खोलें ↗</a>
            {selectedLandSource.mapUrl && <a className="font-semibold text-blue-700 underline" href={selectedLandSource.mapUrl} target="_blank" rel="noopener noreferrer">भू-नक्शा खोलें ↗</a>}
          </div>
        </div>
        <p className="mt-2 text-xs text-orange-800">ध्यान दें: मालिकाना हक, विवाद-मुक्त स्थिति या रजिस्ट्री की कानूनी वैधता केवल इस लिंक से प्रमाणित नहीं होती। खसरा/गाटा नंबर, जिला, तहसील और गाँव के आधिकारिक रिकॉर्ड तथा मूल दस्तावेज़ अलग से जाँचें।</p>
      </section>

      <section className="no-print card mb-6 p-5">
        <fieldset className="mb-4"><legend className="field-label">रिपोर्ट की भाषा / Report language</legend><div className="flex gap-5 text-sm"><label><input type="radio" name="report-language" checked={language === "hi"} onChange={() => setLanguage("hi")} /> हिंदी</label><label><input type="radio" name="report-language" checked={language === "en"} onChange={() => setLanguage("en")} /> English</label></div></fieldset>
        <h2 className="font-display text-base font-bold text-navy-900 mb-3">क्या विश्लेषण करना है?</h2>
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
              {m === 'single' ? 'एक प्रॉपर्टी' : 'प्रॉपर्टी A बनाम B'}
            </button>
          ))}
        </div>

        {properties.length === 0 ? (
          <p className="rounded-xl bg-navy-50 p-4 text-sm text-navy-800">
            कोई प्रॉपर्टी जोड़ी नहीं गई है। पहले प्रॉपर्टी जोड़ें, फिर यहाँ विश्लेषण करें।
          </p>
        ) : mode === 'single' ? (
          <label className="block">
            <span className="field-label">प्रॉपर्टी चुनें</span>
            <select className="field-input" value={singleId} onChange={(e) => setSingleId(e.target.value)}>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {nameOf(p.id)} — {p.city?.trim() || p.locality?.trim() || p.location?.trim() || p.address?.trim() || 'लोकेशन दर्ज नहीं'}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="field-label">प्रॉपर्टी A</span>
              <select className="field-input" value={idA} onChange={(e) => setIdA(e.target.value)}>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {nameOf(p.id)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="field-label">प्रॉपर्टी B</span>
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

        <p className="mt-3 text-xs text-slate-600">
          Online analysis shares selected public property details, price and size. Your saved address,
          display name and notes are not included as identity fields. Add only public city, locality
          or project names in the property details before requesting analysis.
        </p>
        <button
          type="button"
          className="btn-primary mt-4 w-full sm:w-auto"
          onClick={run}
          disabled={loading || properties.length === 0 || (mode === 'compare' && idA === idB)}
        >
          {loading ? (
            <>
              <Loader2 size={18} className="animate-spin" /> विश्लेषण हो रहा है...
            </>
          ) : (
            <>
              <BrainCircuit size={18} /> विश्लेषण शुरू करें
            </>
          )}
        </button>
      </section>

      {loading && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-navy-100 bg-white p-5 text-sm text-navy-700 shadow-soft">
          <Loader2 size={20} className="animate-spin text-gold-600" />
          विश्लेषण सेवा से परिणाम की प्रतीक्षा हो रही है। इसमें थोड़ा समय लग सकता है।
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-5">
          <p className="flex items-start gap-2 text-sm text-red-800">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            {error}
          </p>
          <button type="button" onClick={run} className="btn-secondary mt-3 !py-2 text-sm">
            <RefreshCw size={15} /> फिर से प्रयास करें
          </button>
        </div>
      )}

      {analysis && <AnalysisResult a={analysis} language={language} />}
      {comparison && <ComparisonResult r={comparison} language={language} />}
    </div>
  );
}

function AnalysisResult({ a: an, language }: { a: PropertyAnalysis; language: 'hi' | 'en' }) {
  const [speaking, setSpeaking] = useState(false);
  const speak = () => {
    if (!('speechSynthesis' in window)) return;
    if (speaking) { window.speechSynthesis.cancel(); setSpeaking(false); return; }

    const startSpeaking = () => {
      const utterance = new SpeechSynthesisUtterance(speechText(an));
      const voices = window.speechSynthesis.getVoices();
      const targetLang = language === 'en' ? 'en-IN' : 'hi-IN';
      const femaleVoiceHints = /female|woman|lekha|swara|aditi|heera|priya|neerja|google.*hindi/i;
      const matchingLanguage = voices.filter((voice) =>
        voice.lang.toLowerCase().startsWith(language === 'en' ? 'en' : 'hi')
      );
      const selectedVoice =
        matchingLanguage.find((voice) => femaleVoiceHints.test(voice.name)) ||
        matchingLanguage.find((voice) => /female|woman/i.test(voice.name)) ||
        voices.find((voice) => voice.lang.toLowerCase() === targetLang.toLowerCase());

      if (selectedVoice) utterance.voice = selectedVoice;
      utterance.lang = targetLang;
      utterance.rate = 0.9;
      utterance.pitch = 1.08;
      utterance.volume = 1;
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      setSpeaking(true);
      window.speechSynthesis.speak(utterance);
    };

    window.speechSynthesis.cancel();
    if (window.speechSynthesis.getVoices().length === 0) {
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.onvoiceschanged = null;
        startSpeaking();
      };
      window.speechSynthesis.getVoices();
    } else {
      startSpeaking();
    }
  };
  const [shared, setShared] = useState(false);
  return (
    <section className="animate-fade-in-up">
      {an.data_basis === 'insufficient_input' && an.insufficient_data_reason && (
        <div className="mb-4 rounded-2xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-900">
          {an.insufficient_data_reason}
        </div>
      )}
      {an.data_basis === 'ai_generated_unverified' && (<div className="mb-4 rounded-2xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-900">AI-generated draft — not live-verified. No live source search was performed. Do not treat project-specific claims or risk scores as verified.</div>)}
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

      <Section title="1. मुख्य सारांश">
        <p className="text-sm text-navy-800">{an.locality_profile.summary}</p>
      </Section>

      <Section title="2. इलाके का परिचय">
        <p className="text-sm text-navy-800">{an.locality_profile.transport}</p>
      </Section>

      <Section title="3. जनसांख्यिकीय विश्लेषण">
        <p className="text-sm text-navy-800">{an.locality_profile.demographics}</p>
        <p className="mt-2 text-sm text-navy-800">{an.locality_profile.employment}</p>
        <p className="mt-2 text-xs italic text-slate-500">{an.locality_profile.verified_vs_estimates_note}</p>
      </Section>

      <Section title="4. इलाके के फायदे">
        <ItemList items={an.merits} icon="check" />
      </Section>

      <Section title="5. इलाके की कमियाँ">
        <ItemList items={an.demerits} icon="x" />
      </Section>

      <Section title="6. रजिस्ट्री और कानूनी स्थिति">
        <RegistryBanner an={an} />
        <div className="mt-3 space-y-2 text-sm">
          <Detail label="RERA पंजीकरण" value={an.registry_legal.rera_registered === null ? 'सत्यापित नहीं' : an.registry_legal.rera_registered ? 'हाँ (RERA में पंजीकृत)' : 'नहीं / रिकॉर्ड नहीं मिला'} />
          <Detail label="भूमि का मालिकाना हक" value={an.registry_legal.land_title_info} />
          <Detail label="प्राधिकरण का बकाया" value={an.registry_legal.authority_dues_info} />
          <Detail label="CC / OC प्रमाणपत्र" value={an.registry_legal.cc_oc_status} />
          <Detail label="मुकदमेबाज़ी" value={an.registry_legal.litigation_info} />
          {an.registry_legal.restrictions.length > 0 && (
            <div className="rounded-xl bg-red-50 p-3 text-red-800">
              <p className="font-semibold text-sm">दर्ज प्रतिबंध</p>
              <ul className="mt-1 list-disc pl-5 space-y-1 text-sm">
                {an.registry_legal.restrictions.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Section>

      <Section title="7. बिल्डर की पृष्ठभूमि">
        <div className="space-y-2 text-sm">
          <Detail label="पिछला रिकॉर्ड" value={an.builder_background.track_record} />
          <Detail label="पूरे किए गए प्रोजेक्ट" value={an.builder_background.delivered_projects} />
          <Detail label="देरी वाले प्रोजेक्ट" value={an.builder_background.delayed_projects} />
          <Detail label="शिकायतें" value={an.builder_background.complaints} />
          <Detail label="नियामकीय कार्रवाई" value={an.builder_background.regulatory_action} />
          <Detail label="मुकदमेबाज़ी" value={an.builder_background.litigation_info} />
          <Detail label="कब्ज़ा / ऑक्यूपेंसी" value={an.builder_background.occupancy_info} />
          <p className="rounded-xl bg-navy-50 p-3 text-xs text-navy-700">
            {an.builder_background.facts_vs_allegations_note}
          </p>
        </div>
      </Section>

      <Section title="8. बुनियादी सुविधाओं का विश्लेषण">
        <p className="text-sm text-navy-800">{an.infrastructure}</p>
      </Section>

      <Section title="9. जोखिम स्कोरकार्ड">
        <RiskScorecardView scores={an.risk_scores} />
        <p className="mt-3 text-sm text-navy-800">{an.overall_risk_comment}</p>
      </Section>

      {an.red_flags.length > 0 && (
        <Section title="खतरे के संकेत">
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

      <Section title="10. जाँचने वाले दस्तावेज़">
        <ul className="list-disc space-y-1 pl-5 text-sm text-navy-800">
          {an.documents_to_verify.map((d, i) => (
            <li key={i}>{d}</li>
          ))}
        </ul>
      </Section>

      <Section title="11. बिल्डर से पूछने वाले सवाल">
        <ul className="list-disc space-y-1 pl-5 text-sm text-navy-800">
          {an.questions_for_builder.map((q, i) => (
            <li key={i}>{q}</li>
          ))}
        </ul>
      </Section>

      <Section title="12. स्रोत">
        <SourceList sources={an.sources} />
      </Section>

      <Section title="13. अंतिम सावधानी और सुझाव">
        <p className="rounded-2xl border border-gold-300 bg-gold-50 p-4 text-sm text-gold-900">
          {an.final_caution}
        </p>
      </Section>

      <div className="no-print mt-6 flex flex-wrap gap-3">
        <button type="button" className="btn-secondary" onClick={speak}>{speaking ? "Stop audio" : "Listen to report / रिपोर्ट सुनें"}</button>
        <button type="button" className="btn-primary" onClick={() => window.print()}>
          <FileDown size={18} /> रिपोर्ट डाउनलोड / प्रिंट करें
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={async () => {
            const text = `अGyan360 AI Property Analysis — ${an.project_name || an.locality || an.city}\n${an.locality_profile.summary}`;
            try {
              if (navigator.share) {
                await navigator.share({ title: 'अGyan360 Analysis', text });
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
          <Share2 size={18} /> {shared ? 'कॉपी हो गया' : 'शेयर करें'}
        </button>
      </div>
    </section>
  );
}

function ComparisonResult({ r, language }: { r: ComparisonReport; language: 'hi' | 'en' }) {
  const [speaking, setSpeaking] = useState(false);
  const speak = () => {
    if (!('speechSynthesis' in window)) return;
    if (speaking) { window.speechSynthesis.cancel(); setSpeaking(false); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(comparisonSpeechText(r, language));
    const targetLang = language === 'en' ? 'en-IN' : 'hi-IN';
    const voices = window.speechSynthesis.getVoices();
    const matching = voices.filter((voice) => voice.lang.toLowerCase().startsWith(language === 'en' ? 'en' : 'hi'));
    const preferred = matching.find((voice) => /female|woman|lekha|swara|aditi|heera|priya|neerja|google.*hindi/i.test(voice.name)) || matching.find((voice) => /female|woman/i.test(voice.name)) || voices.find((voice) => voice.lang.toLowerCase() === targetLang.toLowerCase());
    if (preferred) u.voice = preferred;
    u.lang = targetLang; u.rate = 0.86; u.pitch = 1.08; u.volume = 1;
    u.onend = () => setSpeaking(false); u.onerror = () => setSpeaking(false);
    setSpeaking(true); window.speechSynthesis.speak(u);
  };
  return (
    <section className="animate-fade-in-up">
      <div className="no-print mb-3"><button type="button" className="btn-secondary" onClick={speak}>{speaking ? "Stop audio" : "Listen to comparison / तुलना सुनें"}</button></div>
      <Section title={`Property A vs Property B — ${r.a_name} vs ${r.b_name}`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] text-sm">
            <thead>
              <tr className="bg-navy-800 text-white">
                <th className="p-3 text-left font-display font-semibold">तुलना का आधार</th>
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
                        {f.better === 'a' ? 'A बेहतर' : 'B बेहतर'}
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

      <Section title="विश्लेषक की राय">
        <div className="space-y-3 text-sm text-navy-800">
          <Detail label="बेहतर सत्यापित बुनियादी स्थिति" value={r.verdict.better_verified_fundamentals} />
          <Detail label="अधिक कानूनी / रजिस्ट्री जोखिम" value={r.verdict.greater_legal_registry_risk} />
          <Detail label="बेहतर बुनियादी सुविधाएँ" value={r.verdict.better_infrastructure} />
          <Detail label="अधिक दर्ज चिंताएँ" value={r.verdict.more_documented_concerns} />
        </div>
      </Section>

      {r.red_flags_a.length + r.red_flags_b.length > 0 && (
        <Section title="खतरे के संकेत">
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

      <Section title="अधूरी जानकारी">
        <ul className="list-disc space-y-1 pl-5 text-sm text-navy-800">
          {r.verdict.missing_information.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ul>
      </Section>

      <Section title="बुकिंग राशि देने से पहले जाँचें">
        <ul className="list-disc space-y-1 pl-5 text-sm text-navy-800">
          {r.verdict.verify_before_paying.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ul>
      </Section>

      <Section title="अंतिम सावधानी">
        <p className="rounded-2xl border border-gold-300 bg-gold-50 p-4 text-sm text-gold-900">
          {r.final_caution}
        </p>
      </Section>

      <div className="no-print mt-6">
        <button type="button" className="btn-primary" onClick={() => window.print()}>
          <FileDown size={18} /> रिपोर्ट डाउनलोड / प्रिंट करें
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
        <p className="font-semibold">रजिस्ट्री की स्थिति: {status}</p>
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
                {s.score === null ? 'पर्याप्त जानकारी नहीं' : `${s.score}/100`}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">विश्वसनीयता: {s.confidence}</p>
            <p className="mt-1 text-xs text-slate-600">{s.reason}</p>
          </div>
        );
      })}
    </div>
  );
}

function ItemList({ items, icon }: { items: MeritDemeritItem[]; icon: 'check' | 'x' }) {
  if (items.length === 0) {
    return <p className="text-sm text-slate-500">कोई जानकारी उपलब्ध नहीं है।</p>;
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
              {it.category} · {it.source} · {it.info_date || 'तारीख उपलब्ध नहीं'}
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
        स्वतंत्र रूप से सत्यापित नहीं। इस विश्लेषण के दौरान किसी लाइव स्रोत की जाँच नहीं की गई।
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
              {s.verification_status === 'Official record' ? 'आधिकारिक रिकॉर्ड' : s.verification_status === 'Media report' ? 'मीडिया रिपोर्ट' : 'असत्यापित'}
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
            जानकारी की तारीख: {s.info_date || 'उपलब्ध नहीं'} · जाँच की तारीख: {s.date_checked || 'दर्ज नहीं'}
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
      <span className="font-medium text-navy-800">{value || 'स्वतंत्र रूप से सत्यापित नहीं।'}</span>
    </div>
  );
}
