import { validateDecision } from './buyerDecision.ts';
import type { Property } from '@/types';
import { emptyProperty } from '../types.ts';

import { DEMO_MODE, PORTAL_MODE, INTELLIGENCE_MODE } from './demoMode.ts';

function storageKey() {
  if (PORTAL_MODE) {
    const scope = typeof document === 'undefined' ? '' : document.querySelector<HTMLMetaElement>('meta[name=agyan-portal-scope]')?.content || '';
    if (!/^[0-9a-f]{64}$/.test(scope)) throw new Error('Private portal scope unavailable');
    return 'agyan360_property_portal_sample_v1:' + scope;
  }
  if (INTELLIGENCE_MODE) return 'agyan360_property_intelligence_sample_v3';
  return DEMO_MODE ? 'agyan360_property_calculator_client_demo_v1' : 'agyan360_properties_v1';
}

function normalizeProperty(value: unknown): Property | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Partial<Property> & Record<string, unknown>;
  const defaults = emptyProperty();
  const location = String(raw.location || raw.locality || raw.address || '');
  const locality = String(raw.locality || location);
  const city = String(raw.city || '');
  let buyerDecision: Property['buyerDecision'];
  try { buyerDecision = validateDecision(raw.buyerDecision); } catch { buyerDecision = undefined; }
  return {
    ...defaults,
    ...raw,
    id: String(raw.id || defaults.id),
    name: String(raw.name || ''),
    location,
    address: String(raw.address || ''),
    city,
    locality,
    projectName: String(raw.projectName || raw.name || ''),
    builderName: String(raw.builderName || ''),
    reraNumber: String(raw.reraNumber || ''),
    registryStatus: (raw.registryStatus as Property['registryStatus']) || 'Not verified',
    possessionStatus: (raw.possessionStatus as Property['possessionStatus']) || 'Unknown',
    facilities: Array.isArray(raw.facilities) ? raw.facilities.map(String) : [],
    imageUrls: Array.isArray(raw.imageUrls) ? raw.imageUrls.map(String) : [],
    createdAt: String(raw.createdAt || defaults.createdAt),
    ...(buyerDecision===undefined ? { buyerDecision: undefined } : { buyerDecision }),
  } as Property;
}

export function loadProperties(): Property[] {
  try {
    const raw = localStorage.getItem(storageKey());
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeProperty).filter((p): p is Property => p !== null);
  } catch {
    return [];
  }
}

export function saveProperties(properties: Property[]): boolean {
  try {
    localStorage.setItem(storageKey(), JSON.stringify(properties));
    return true;
  } catch {
    return false;
  }
}

// Import compares the current view's persisted snapshot before writing. A stale
// page must not replace records changed in another tab. localStorage does not
// provide cross-tab transactions, so avoid deliberately concurrent writes.
export function saveImportedProperties(expected: readonly Property[], next: Property[]): boolean {
  try {
    const persisted = localStorage.getItem(storageKey());
    if (persisted !== JSON.stringify(expected) && !(persisted === null && expected.length === 0)) {
      return false;
    }
    localStorage.setItem(storageKey(), JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}
