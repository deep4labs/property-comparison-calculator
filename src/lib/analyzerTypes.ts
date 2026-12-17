// Shared types for the AI Property Intelligence & Risk Analyzer.
// Used by both the edge function and the frontend.

export interface SourceRef {
  source_name: string;
  url: string;
  info_date: string; // publication or last-updated date, 'YYYY-MM-DD' or '' if unknown
  date_checked: string; // when the AI last looked at this source
  verification_status: 'Official record' | 'Media report' | 'Unverified';
}

export interface MeritDemeritItem {
  point: string; // in Hindi (default) or English
  category: string;
  info_date: string;
  source: string; // short source name, e.g. 'UP RERA' or 'News report'
}

export interface RiskScore {
  score: number | null; // 0-100, null = insufficient data
  confidence: 'High' | 'Medium' | 'Low';
  reason: string;
}

export interface RiskScorecard {
  locality: RiskScore;
  legal_registry: RiskScore;
  builder: RiskScore;
  construction_possession: RiskScore;
  infrastructure: RiskScore;
  investment_resale: RiskScore;
}

export interface RegistryLegalStatus {
  rera_registered: boolean | null; // null = unknown
  rera_number_checked: string;
  registry_status: string; // one of: 'Registered', 'Eligible for registry', 'Registry completed', 'Not verified', or a descriptive phrase
  registry_verified: boolean; // true only if confirmed from an official/authoritative source
  land_title_info: string;
  authority_dues_info: string;
  cc_oc_status: string;
  litigation_info: string;
  restrictions: string[];
  notes: string;
}

export interface BuilderBackground {
  track_record: string;
  delivered_projects: string;
  delayed_projects: string;
  complaints: string; // separated into verified facts vs allegations
  regulatory_action: string;
  litigation_info: string;
  occupancy_info: string;
  facts_vs_allegations_note: string;
}

export interface LocalityProfile {
  summary: string;
  demographics: string;
  employment: string;
  schools: string;
  hospitals: string;
  shopping: string;
  transport: string;
  metro_connectivity: string;
  utilities: string;
  pollution_traffic: string;
  waterlogging: string;
  social_infrastructure: string;
  verified_vs_estimates_note: string;
}

export interface PropertyAnalysis {
  schema_version: 1;
  language: 'hi' | 'en';
  generated_at: string;
  city: string;
  locality: string;
  project_name: string;
  builder_name: string;
  data_basis: 'live_ai_research' | 'cached' | 'static_locality_knowledge' | 'ai_generated_unverified' | 'insufficient_input';
  insufficient_data_reason?: string;
  locality_profile: LocalityProfile;
  merits: MeritDemeritItem[];
  demerits: MeritDemeritItem[];
  registry_legal: RegistryLegalStatus;
  builder_background: BuilderBackground;
  infrastructure: string;
  connectivity: string;
  possession_risk: string;
  resale_potential: string;
  risk_scores: RiskScorecard;
  overall_risk_comment: string;
  red_flags: string[];
  documents_to_verify: string[];
  questions_for_builder: string[];
  sources: SourceRef[];
  final_caution: string;
}

export interface ComparisonFactor {
  factor: string; // Hindi label
  a: string;
  b: string;
  better: 'a' | 'b' | 'equal' | 'unknown'; // which property looks better on verified evidence
}

export interface ComparisonReport {
  schema_version: 1;
  language: 'hi' | 'en';
  generated_at: string;
  a_name: string;
  b_name: string;
  factors: ComparisonFactor[];
  verdict: {
    better_verified_fundamentals: string;
    greater_legal_registry_risk: string;
    better_infrastructure: string;
    more_documented_concerns: string;
    missing_information: string[];
    verify_before_paying: string[];
  };
  overall_risk_comment: string;
  red_flags_a: string[];
  red_flags_b: string[];
  final_caution: string;
}

export function buildQueryKey(input: {
  city: string;
  locality: string;
  projectName: string;
  builderName: string;
  reraNumber: string;
}): string {
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
  return [input.city, input.locality, input.projectName, input.builderName, input.reraNumber]
    .map(norm)
    .filter(Boolean)
    .join('|');
}
