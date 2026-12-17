import type { ComparisonReport, PropertyAnalysis } from '@/lib/analyzerTypes';
import { buildStaticAnalysis } from '@/lib/localityKnowledge';
import type { Property } from '@/types';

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
  return {
    city: p.city,
    locality: p.locality || p.location,
    projectName: p.projectName || p.name,
    builderName: p.builderName,
    reraNumber: p.reraNumber,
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
  const res = await fetch(FUNCTION_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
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

export async function analyzeProperty(
  input: AnalyzerInput,
  language: 'hi' | 'en'
): Promise<PropertyAnalysis> {
  const json = await post({ mode: 'single', language, ...input });
  if (json.code === 'AI_UNAVAILABLE') return buildStaticAnalysis(input);
  if (!json.analysis) throw new Error('Unexpected response from analysis service');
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
  if (!json.comparison) throw new Error('Unexpected response from comparison service');
  return json.comparison;
}
