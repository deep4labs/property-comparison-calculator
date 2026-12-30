import type { ComparisonReport, PropertyAnalysis } from '@/lib/analyzerTypes';
import { buildStaticAnalysis } from '@/lib/localityKnowledge';
import type { Property } from '@/types';
import { DEMO_MODE } from '@/lib/demoMode';

const FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze-property`;
const ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export interface AnalyzerInput {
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
}

export function inputFromProperty(p: Property): AnalyzerInput {
  // Legacy saved records can normalize address into locality and display
  // nickname into projectName. Never use those private aliases as identity.
  const normalize = (value: string) => value.trim().replace(/\s+/g, ' ').toLowerCase();
  const privateMarkers = [p.address, p.name, p.notes, p.id]
    .map(value => normalize(value || ''))
    .filter(Boolean);
  const publicField = (value: string) => {
    const clean = (value || '').trim();
    const normalized = normalize(clean);
    if (privateMarkers.some(marker => normalized === marker ||
      (marker.length >= 4 && normalized.includes(marker)))) return '';
    return clean;
  };
  const identity = {
    city: publicField(p.city),
    locality: publicField(p.locality),
    projectName: publicField(p.projectName),
  };
  if (!identity.city && !identity.locality && !identity.projectName) {
    throw new Error('Add a public city, locality or project name in the property details before online analysis. Private address and saved name are not sent.');
  }
  return {
    ...identity,
    builderName: publicField(p.builderName),
    reraNumber: publicField(p.reraNumber),
    registryStatus: p.registryStatus,
    possessionStatus: p.possessionStatus,
    propertyType: p.type,
    price: p.price,
    area: p.area,
    areaUnit: p.areaUnit,
  };
}

interface RawResponse {
  analysis?: PropertyAnalysis;
  comparison?: ComparisonReport;
  error?: string;
  code?: string;
}

async function post(body: unknown): Promise<RawResponse> {
  if (DEMO_MODE) throw new Error('Live analysis is disabled in this client demo.');
  if (!import.meta.env.VITE_SUPABASE_URL || !ANON_KEY) {
    throw new Error('Analysis service is not configured. Please contact support.');
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 90000);
  let res: Response;
  try {
    res = await fetch(FUNCTION_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${ANON_KEY}`,
        apikey: ANON_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Analysis is taking too long. Please try again.');
    }
    throw new Error('Could not connect to the analysis service. Check your internet and retry.');
  } finally {
    window.clearTimeout(timeoutId);
  }

  let json: RawResponse;
  try {
    json = await res.json();
  } catch {
    throw new Error(`Server returned an unreadable response (${res.status})`);
  }
  if (!res.ok) {
    if (json.code === 'AI_UNAVAILABLE') return json;
    throw new Error(json.error || `Request failed (${res.status})`);
  }
  return json;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidAnalysis(value: unknown): value is PropertyAnalysis {
  if (!isRecord(value)) return false;
  const risk = value.risk_scores;
  const registry = value.registry_legal;
  const locality = value.locality_profile;
  const builder = value.builder_background;
  if (!isRecord(risk) || !isRecord(registry) || !isRecord(locality) || !isRecord(builder)) return false;
  const riskKeys = ['locality', 'legal_registry', 'builder', 'construction_possession', 'infrastructure', 'investment_resale'];
  return (
    riskKeys.every((key) => isRecord(risk[key])) &&
    Array.isArray(registry.restrictions) &&
    Array.isArray(value.merits) &&
    Array.isArray(value.demerits) &&
    Array.isArray(value.sources) &&
    Array.isArray(value.red_flags) &&
    Array.isArray(value.documents_to_verify) &&
    Array.isArray(value.questions_for_builder)
  );
}

function isValidComparison(value: unknown): value is ComparisonReport {
  if (!isRecord(value) || !isRecord(value.verdict)) return false;
  return (
    Array.isArray(value.factors) &&
    Array.isArray(value.red_flags_a) &&
    Array.isArray(value.red_flags_b) &&
    Array.isArray(value.verdict.missing_information) &&
    Array.isArray(value.verdict.verify_before_paying)
  );
}

export async function analyzeProperty(
  input: AnalyzerInput,
  language: 'hi' | 'en'
): Promise<PropertyAnalysis> {
  const json = await post({ mode: 'single', language, ...input });
  if (json.code === 'AI_UNAVAILABLE') return buildStaticAnalysis(input);
  if (!isValidAnalysis(json.analysis)) throw new Error('The analysis service returned incomplete data. Please retry; the page has been protected from an invalid report.');
  return json.analysis;
}

export async function compareProperties(
  a: AnalyzerInput,
  b: AnalyzerInput,
  language: 'hi' | 'en'
): Promise<ComparisonReport> {
  const json = await post({
    mode: 'compare',
    language,
    ...a,
    cityB: b.city,
    localityB: b.locality,
    projectNameB: b.projectName,
    builderNameB: b.builderName,
    reraNumberB: b.reraNumber,
    registryStatusB: b.registryStatus,
    possessionStatusB: b.possessionStatus,
    propertyTypeB: b.propertyType,
    priceB: b.price,
    areaB: b.area,
    areaUnitB: b.areaUnit,
  });
  if (json.error) throw new Error(json.error);
  if (!isValidComparison(json.comparison)) throw new Error('The comparison service returned incomplete data. Please retry.');
  return json.comparison;
}
