import type { Property } from '@/types';

const STORAGE_KEY = 'agyan360_properties_v1';

export function loadProperties(): Property[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as Property[];
  } catch {
    return [];
  }
}

export function saveProperties(properties: Property[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(properties));
  } catch {
    // Storage full or unavailable; in-memory state still works
  }
}
