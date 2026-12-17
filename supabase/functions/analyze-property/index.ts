import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface AnalyzeRequest {
  mode: 'single' | 'compare';
  language?: 'hi' | 'en';
  city: string;
  locality: string;
  projectName: string;
  builderName: string;
  reraNumber: string;
  registryStatus: string;
  possessionStatus: string;
  propertyType: string;
  price: number;
  area: number;
  areaUnit: string;
  // For compare mode, a second property
  cityB?: string;
  localityB?: string;
  projectNameB?: string;
  builderNameB?: string;
  reraNumberB?: string;
  registryStatusB?: string;
  possessionStatusB?: string;
  propertyTypeB?: string;
  priceB?: number;
  areaB?: number;
  areaUnitB?: string;
}

const SYSTEM_PROMPT = `You are an independent Indian real-estate research analyst working for property buyers.
You are NOT a salesperson. Your job is to research a specific locality and project honestly and
evidence-first, and to identify red flags before discussing any benefits.

HARD RULES:
- Respond ONLY in Hindi (Devanagari) unless the request explicitly asks for English.
- Never fabricate government records, registry status, RERA numbers, or statistics.
- If you do not have reliable data on a point, say so explicitly using the phrase
  "Information not independently verified" or, in Hindi, "स्वतंत्र रूप से सत्यापित नहीं".
- Distinguish clearly between: (a) official records, (b) media reports, (c) rumours or unconfirmed claims.
- If evidence is insufficient to produce a numeric risk score, set that score to null and explain why.
- Never assume registry is available just because RERA registration exists, and never assume registry
  is blocked just because other projects in the same locality have problems.
- Registry status must be reported as one of: "Registered", "Eligible for registry", "Registry completed",
  "Not verified", or a short descriptive phrase. If you cannot verify it, use exactly
  "Registry status requires official confirmation." and set registry_verified=false.
- Never guarantee appreciation, returns, or safety.
- Highlight documented disputes, insolvency, litigation, authority dues or possession delays before
  mentioning any positive aspect.
- Cite every important finding with a source name, URL (real, do not invent), publication/update date,
  the date you checked it, and a verification status from: "Official record" | "Media report" | "Unverified".
- If you do not actually have live access to a source, do not pretend you do. Mark such sources as
  "Unverified" and say clearly that live checking was not possible.

The output must be a single JSON object matching the requested schema exactly, with no extra text.`;

function userPrompt(input: AnalyzeRequest, isCompare: boolean): string {
  const base = `Analyse this Indian property for a prospective buyer.
City: ${input.city || '(not provided)'}
Sector/Locality: ${input.locality || '(not provided)'}
Project/Society: ${input.projectName || '(not provided)'}
Builder/Developer: ${input.builderName || '(not provided)'}
RERA Number: ${input.reraNumber || '(not provided)'}
Registry Status (as known by buyer): ${input.registryStatus || 'Not verified'}
Possession Status: ${input.possessionStatus || 'Unknown'}
Property Type: ${input.propertyType || '(not provided)'}
Price: ${input.price || '(not provided)'} INR
Size: ${input.area || '(not provided)'} ${input.areaUnit || ''}`;

  if (!isCompare) {
    return `${base}

Produce a JSON object with exactly this shape:
{
  "schema_version": 1,
  "language": "hi",
  "generated_at": "ISO date",
  "city": "...", "locality": "...", "project_name": "...", "builder_name": "...",
  "data_basis": "live_ai_research" | "static_locality_knowledge" | "insufficient_input",
  "insufficient_data_reason": "only if data_basis=insufficient_input",
  "locality_profile": { "summary", "demographics", "employment", "schools", "hospitals", "shopping",
    "transport", "metro_connectivity", "utilities", "pollution_traffic", "waterlogging",
    "social_infrastructure", "verified_vs_estimates_note" },
  "merits": [{ "point", "category", "info_date", "source" }],
  "demerits": [{ "point", "category", "info_date", "source" }],
  "registry_legal": { "rera_registered": true|false|null, "rera_number_checked",
    "registry_status", "registry_verified": boolean, "land_title_info", "authority_dues_info",
    "cc_oc_status", "litigation_info", "restrictions": [..], "notes" },
  "builder_background": { "track_record", "delivered_projects", "delayed_projects", "complaints",
    "regulatory_action", "litigation_info", "occupancy_info", "facts_vs_allegations_note" },
  "infrastructure": "...", "connectivity": "...", "possession_risk": "...", "resale_potential": "...",
  "risk_scores": {
    "locality": { "score": 0-100|null, "confidence": "High"|"Medium"|"Low", "reason": "..." },
    "legal_registry": { ... }, "builder": { ... }, "construction_possession": { ... },
    "infrastructure": { ... }, "investment_resale": { ... }
  },
  "overall_risk_comment": "...",
  "red_flags": [ "..." ],
  "documents_to_verify": [ "..." ],
  "questions_for_builder": [ "..." ],
  "sources": [{ "source_name", "url", "info_date", "date_checked", "verification_status" }],
  "final_caution": "यह AI रिपोर्ट उपलब्ध सार्वजनिक जानकारी पर आधारित प्रारंभिक रिसर्च है। यह कानूनी जाँच, टाइटल सर्च, आधिकारिक रजिस्ट्री पुष्टि या स्वतंत्र प्रॉपर्टी निरीक्षण का विकल्प नहीं है। खरीदारी से पहले संबंधित प्राधिकरण, वकील और आधिकारिक रिकॉर्ड से पुष्टि करें।"
}`;
  }

  return `${base}

SECOND PROPERTY FOR COMPARISON:
City: ${input.cityB || '(not provided)'}
Sector/Locality: ${input.localityB || '(not provided)'}
Project/Society: ${input.projectNameB || '(not provided)'}
Builder/Developer: ${input.builderNameB || '(not provided)'}
RERA Number: ${input.reraNumberB || '(not provided)'}
Registry Status: ${input.registryStatusB || 'Not verified'}
Possession Status: ${input.possessionStatusB || 'Unknown'}
Property Type: ${input.propertyTypeB || '(not provided)'}
Price: ${input.priceB || '(not provided)'} INR
Size: ${input.areaB || '(not provided)'} ${input.areaUnitB || ''}

Compare both properties as an independent analyst. Do NOT automatically favour the cheaper one.
Produce a JSON object with exactly this shape:
{
  "schema_version": 1,
  "language": "hi",
  "generated_at": "ISO date",
  "a_name": "...", "b_name": "...",
  "factors": [
    { "factor": "Locality Merits", "a": "...", "b": "...", "better": "a"|"b"|"equal"|"unknown" },
    { "factor": "Locality Demerits", ... },
    { "factor": "Registry Status", ... },
    { "factor": "Legal Risk", ... },
    { "factor": "Builder Track Record", ... },
    { "factor": "Infrastructure", ... },
    { "factor": "Connectivity", ... },
    { "factor": "Possession Risk", ... },
    { "factor": "Resale Potential", ... },
    { "factor": "Overall Risk", ... }
  ],
  "verdict": {
    "better_verified_fundamentals": "...",
    "greater_legal_registry_risk": "...",
    "better_infrastructure": "...",
    "more_documented_concerns": "...",
    "missing_information": [ "..." ],
    "verify_before_paying": [ "..." ]
  },
  "overall_risk_comment": "...",
  "red_flags_a": [ "..." ],
  "red_flags_b": [ "..." ],
  "final_caution": "यह AI रिपोर्ट उपलब्ध सार्वजनिक जानकारी पर आधारित प्रारंभिक रिसर्च है। यह कानूनी जाँच, टाइटल सर्च, आधिकारिक रजिस्ट्री पुष्टि या स्वतंत्र प्रॉपर्टी निरीक्षण का विकल्प नहीं है। खरीदारी से पहले संबंधित प्राधिकरण, वकील और आधिकारिक रिकॉर्ड से पुष्टि करें।"
}`;
}

// Minimal shape check - prevents malformed AI output from reaching the UI as if it were valid.
function isValidAnalysis(data: unknown): boolean {
  if (typeof data !== 'object' || data === null) return false;
  const d = data as Record<string, unknown>;
  return (
    typeof d.locality_profile === 'object' &&
    d.locality_profile !== null &&
    typeof d.registry_legal === 'object' &&
    d.registry_legal !== null &&
    typeof d.risk_scores === 'object' &&
    d.risk_scores !== null &&
    Array.isArray(d.merits) &&
    Array.isArray(d.demerits) &&
    Array.isArray(d.sources)
  );
}

function isValidComparison(data: unknown): boolean {
  if (typeof data !== 'object' || data === null) return false;
  const d = data as Record<string, unknown>;
  return (
    typeof d.verdict === 'object' &&
    d.verdict !== null &&
    Array.isArray(d.factors) &&
    Array.isArray(d.red_flags_a) &&
    Array.isArray(d.red_flags_b)
  );
}

const GEMINI_MODEL = 'gemini-3.8-flash';

async function callGemini(system: string, user: string): Promise<unknown> {
  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) return null;
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.3,
        },
      }),
    }
  );
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Gemini API error (${res.status})${detail ? `: ${detail.slice(0, 200)}` : ''}`);
  }
  const json = await res.json();
  const parts = json?.candidates?.[0]?.content?.parts;
  const text = Array.isArray(parts)
    ? parts.map((p: { text?: string }) => p?.text ?? '').join('')
    : '';
  if (!text) throw new Error('Gemini returned no content');
  return JSON.parse(text);
}

const hits = new Map<string, number[]>();

// No live search here, so never present output as researched or verified.
function clean(data: unknown) {
  const a = data as Record<string, unknown>;
  const registry = a.registry_legal as Record<string, unknown>;
  const riskScores = a.risk_scores as Record<string, unknown>;
  a.data_basis = 'static_locality_knowledge';
  a.sources = [];
  registry.registry_verified = false;
  if (!Array.isArray(registry.restrictions)) registry.restrictions = [];
  for (const key of ['red_flags', 'documents_to_verify', 'questions_for_builder']) {
    if (!Array.isArray(a[key])) a[key] = [];
  }
  if (!a.builder_background || typeof a.builder_background !== 'object') {
    a.builder_background = {};
  }
  for (const key of ['locality', 'legal_registry', 'builder', 'construction_possession', 'infrastructure', 'investment_resale']) {
    riskScores[key] ??= { score: null, confidence: 'Low', reason: 'Insufficient data' };
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const input: AnalyzeRequest = await req.json();
    const isCompare = input.mode === 'compare';
    const lang = input.language === 'en' ? 'en' : 'hi';

    const bytes = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(JSON.stringify({ cacheSchema: 2, ...input, language: lang }).toLowerCase())
    );
    const queryKey = Array.from(new Uint8Array(bytes), (x) => x.toString(16).padStart(2, '0')).join('');
    const headers = { ...corsHeaders, 'Content-Type': 'application/json' };

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Serve cached result if we have one (avoids repeat AI spend and survives provider outages).
    const { data: cached } = await supabase
      .from('locality_analysis_cache')
      .select('analysis, created_at')
      .eq('query_key', queryKey)
      .maybeSingle();
    // Reuse results for 30 days.
    const cachedResultIsValid = cached?.analysis &&
      (isCompare ? isValidComparison(cached.analysis) : isValidAnalysis(cached.analysis));
    if (cachedResultIsValid && Date.now() - Date.parse(cached.created_at) < 30 * 86400000) {
      return new Response(
        JSON.stringify(isCompare
          ? { comparison: cached.analysis, data_basis: 'cached', cached_at: cached.created_at }
          : { analysis: cached.analysis, data_basis: 'cached', cached_at: cached.created_at }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Best-effort limit per IP (per running instance).
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown';
    const recent = (hits.get(ip) || []).filter((t) => Date.now() - t < 600000);
    if (recent.length >= 10) {
      return new Response(JSON.stringify({ error: 'Too many requests. Try again in 10 minutes.' }), { status: 429, headers });
    }
    hits.set(ip, [...recent, Date.now()]);

    const aiResult = await callGemini(SYSTEM_PROMPT, userPrompt(input, isCompare));

    if (aiResult && (isCompare ? isValidComparison(aiResult) : isValidAnalysis(aiResult))) {
      if (!isCompare) clean(aiResult);
      await supabase
        .from('locality_analysis_cache')
        .upsert({ query_key: queryKey, analysis: aiResult, created_at: new Date().toISOString() }, { onConflict: 'query_key' });
      return new Response(JSON.stringify(isCompare ? { comparison: aiResult } : { analysis: aiResult }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // No AI provider configured, or provider returned unusable output.
    // Be explicit about why, never fabricate.
    const reason = aiResult
      ? 'AI response could not be validated. Please retry; if the problem persists, the analysis service may be misconfigured.'
      : 'AI research service is not configured on the server (missing GEMINI_API_KEY). Without it, only general locality information can be shown, not project-specific research.';
    return new Response(JSON.stringify({ error: reason, code: 'AI_UNAVAILABLE' }), {
      status: 503,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'Unexpected server error',
        code: 'INTERNAL',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
