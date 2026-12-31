import { validateDecision } from './buyerDecision.ts';
import {
  AREA_UNITS, PROPERTY_TYPES, POSSESSION_STATUSES, REGISTRY_STATUSES,
  type Property,
} from '../types.ts';

export const BACKUP_FORMAT = 'agyan360-property-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 1024 * 1024;
const MAX_PROPERTIES = 3;
const STRING_KEYS = [
  'id', 'name', 'type', 'location', 'address', 'areaUnit', 'floor',
  'roadWidth', 'notes', 'city', 'locality', 'projectName', 'builderName',
  'possessionStatus', 'reraNumber', 'registryStatus', 'mapsLink', 'createdAt',
] as const;
const NUMBER_KEYS = [
  'price', 'area', 'bedrooms', 'bathrooms', 'totalFloors', 'ageYears', 'downPayment',
  'interestRate', 'tenureYears', 'registrationPct', 'stampDutyPct', 'brokerage',
  'otherExpenses', 'monthlyRent',
] as const;
const ARRAY_KEYS = ['facilities', 'imageUrls'] as const;
const ALL_KEYS = [...STRING_KEYS, ...NUMBER_KEYS, ...ARRAY_KEYS, 'parking'] as const;
const KEY_SET = new Set<string>([...ALL_KEYS, 'buyerDecision']);

export interface PropertyBackup {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  properties: Property[];
}

export interface ImportPlan {
  next: Property[];
  added: number;
  skipped: number;
}

function record(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function isLink(s: string): boolean {
  try {
    const url = new URL(s);
    return (url.protocol === 'https:' || url.protocol === 'http:') && !!url.hostname &&
      !url.username && !url.password;
  } catch {
    return false;
  }
}

function checkSize(text: string): void {
  if (text.length > MAX_BACKUP_BYTES || new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES) {
    throw new Error('Backup exceeds the 1 MB limit. No changes made.');
  }
}

function validateProperty(value: unknown, index: number, rejectUnknown: boolean): Property {
  const fail = (reason: string): never => { throw new Error('Property ' + (index + 1) + ': ' + reason + '. No changes made.'); };
  if (!record(value)) throw new Error('Invalid property entry. No changes made.');
  if (rejectUnknown && Object.keys(value).some((key) => !KEY_SET.has(key))) {
    fail('unexpected field; only calculator property fields are allowed');
  }
  // Never spread untrusted input. Export and import only the current Property schema.
  const result: Record<string, unknown> = {};
  for (const key of STRING_KEYS) {
    const v = value[key];
    if (typeof v !== 'string' || v.length > 131072) fail('invalid ' + key);
    result[key] = v;
  }
  for (const key of NUMBER_KEYS) {
    const v = value[key];
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > Number.MAX_SAFE_INTEGER) {
      fail('invalid numeric field ' + key);
    }
    result[key] = v;
  }
  for (const key of ARRAY_KEYS) {
    const v = value[key];
    if (!Array.isArray(v) || v.length > 500 || v.some((x) => typeof x !== 'string' || x.length > 131072)) {
      fail('invalid list ' + key);
    }
    result[key] = [...(v as string[])];
  }
  if (typeof value.parking !== 'boolean') fail('invalid parking');
  result.parking = value.parking;
  if(value.buyerDecision !== undefined) { try { result.buyerDecision = validateDecision(value.buyerDecision); } catch { fail('invalid buyer decision fields'); } }
  const p = result as unknown as Property;
  if (!p.id.trim() || p.id.length > 128 || Array.from(p.id).some((c) => c.charCodeAt(0) < 32)) fail('invalid identifier');
  if (!p.name.trim() || !p.location.trim() || p.price <= 0 || p.area <= 0) {
    fail('requires a name, location, positive price and area');
  }
  if (!PROPERTY_TYPES.includes(p.type) || !AREA_UNITS.includes(p.areaUnit) ||
      !POSSESSION_STATUSES.includes(p.possessionStatus) || !REGISTRY_STATUSES.includes(p.registryStatus)) {
    fail('unsupported property type, unit or status');
  }
  if (p.downPayment > p.price || p.tenureYears > 100 || p.interestRate > 100) {
    fail('invalid loan terms');
  }
  if (!Number.isFinite(Date.parse(p.createdAt))) fail('invalid saved date');
  if (p.imageUrls.some((url) => !isLink(url)) || (p.mapsLink.trim() && !isLink(p.mapsLink))) {
    fail('only valid HTTP(S) links without embedded credentials are supported');
  }
  return p;
}

function validatedList(value: unknown, rejectUnknown: boolean): Property[] {
  if (!Array.isArray(value) || value.length > MAX_PROPERTIES) {
    throw new Error('Backup must contain at most three properties. No changes made.');
  }
  const properties = value.map((p, index) => validateProperty(p, index, rejectUnknown));
  const ids = new Set(properties.map((p) => p.id));
  if (ids.size !== properties.length) throw new Error('Backup has duplicate property identifiers. No changes made.');
  return properties;
}

export function serializeBackup(properties: readonly Property[]): string {
  const backup: PropertyBackup = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    properties: validatedList(properties, false),
  };
  const json = JSON.stringify(backup, null, 2);
  checkSize(json);
  return json;
}

export function parseBackup(text: string): PropertyBackup {
  checkSize(text);
  let v: unknown;
  try { v = JSON.parse(text); }
  catch { throw new Error('Not a valid JSON backup. No changes made.'); }
  const rootKeys = ['format', 'version', 'properties'];
  if (!record(v) || v.format !== BACKUP_FORMAT || v.version !== BACKUP_VERSION ||
      Object.keys(v).some((k) => !rootKeys.includes(k))) {
    throw new Error('Not a supported Agyan360 property backup. No changes made.');
  }
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, properties: validatedList(v.properties, true) };
}

// Existing storage.ts normalizes several legacy/blank identity fields on each load.
// Treat exactly those equivalent representations as the same record for replay.
function signature(value: Property): string {
  const p = validateProperty(value, 0, false);
  p.location = p.location || p.locality || p.address || '';
  p.locality = p.locality || p.location;
  p.projectName = p.projectName || p.name || '';
  return JSON.stringify(p);
}

export function planImport(current: readonly Property[], incoming: readonly Property[]): ImportPlan {
  // Existing records are never rewritten; the merged array keeps their values verbatim.
  const checked = validatedList(incoming, true);
  const existing = new Map(current.map((p) => [p.id, p]));
  const additions: Property[] = [];
  let skipped = 0;
  for (const p of checked) {
    const present = existing.get(p.id);
    if (!present) { additions.push(p); continue; }
    if (signature(present) !== signature(p)) {
      throw new Error('A backup property conflicts with an existing saved property. No changes made; existing records were kept.');
    }
    skipped++;
  }
  if (current.length + additions.length > MAX_PROPERTIES) {
    throw new Error('Import would exceed the three-property limit. No changes made.');
  }
  return { next: [...current, ...additions], added: additions.length, skipped };
}
