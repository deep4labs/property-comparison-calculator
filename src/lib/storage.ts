import type { Property } from '@/types';
import { emptyProperty } from '@/types';

const STORAGE_KEY = 'agyan360_properties_v1';

function normalizeProperty(value: unknown): Property | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Partial<Property> & Record<string, unknown>;
  const defaults = emptyProperty();
  const location = String(raw.location || raw.locality || raw.address || '');
  const locality = String(raw.locality || location);
  const city = String(raw.city || '');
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
  } as Property;
}

export function loadProperties(): Property[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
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
    localStorage.setItem(STORAGE_KEY, JSON.stringify(properties));
    return true;
  } catch {
    return false;
  }
}
