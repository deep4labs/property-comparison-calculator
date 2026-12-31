import type { BuyerDecision } from './lib/buyerDecision';

export type PropertyType = 'Flat' | 'Apartment' | 'Plot' | 'House' | 'Villa' | 'Commercial';
export type AreaUnit = 'sq.ft.' | 'sq.yd.' | 'sq.m.';

export type PossessionStatus = 'Ready' | 'Under Construction' | 'Unknown';
export type RegistryStatus =
  | 'Registered'
  | 'Eligible for registry'
  | 'Registry completed'
  | 'Not verified';

export interface NearbyFacility {
  id: string;
  label: string;
}

export interface Property {
  id: string;
  name: string;
  type: PropertyType;
  location: string;
  address: string;
  price: number;
  area: number;
  areaUnit: AreaUnit;
  bedrooms: number;
  bathrooms: number;
  floor: string;
  totalFloors: number;
  ageYears: number;
  parking: boolean;
  roadWidth: string;
  facilities: string[];
  imageUrls: string[];
  notes: string;
  // Financing
  downPayment: number;
  interestRate: number;
  tenureYears: number;
  // Costs
  registrationPct: number;
  stampDutyPct: number;
  brokerage: number;
  otherExpenses: number;
  // Rental
  monthlyRent: number;
  // AI analyzer: locality & project identity
  city: string;
  locality: string;
  projectName: string;
  builderName: string;
  possessionStatus: PossessionStatus;
  reraNumber: string;
  registryStatus: RegistryStatus;
  mapsLink: string;
  createdAt: string;
  buyerDecision?: BuyerDecision;
}

export const PROPERTY_TYPES: PropertyType[] = ['Flat', 'Apartment', 'Plot', 'House', 'Villa', 'Commercial'];
export const AREA_UNITS: AreaUnit[] = ['sq.ft.', 'sq.yd.', 'sq.m.'];

export const POSSESSION_STATUSES: PossessionStatus[] = ['Ready', 'Under Construction', 'Unknown'];
export const REGISTRY_STATUSES: RegistryStatus[] = [
  'Registered',
  'Eligible for registry',
  'Registry completed',
  'Not verified',
];

export const FOCUS_CITIES = [
  'Greater Noida',
  'Noida',
  'Greater Noida West',
  'Yamuna Expressway',
  'Ghaziabad',
  'Gurugram',
  'Delhi NCR',
];

export const FACILITY_OPTIONS: NearbyFacility[] = [
  { id: 'school', label: 'School' },
  { id: 'hospital', label: 'Hospital' },
  { id: 'market', label: 'Market / Mall' },
  { id: 'metro', label: 'Metro / Bus' },
  { id: 'park', label: 'Park' },
  { id: 'railway', label: 'Railway Station' },
  { id: 'airport', label: 'Airport' },
  { id: 'office', label: 'Office Hub' },
];

export function emptyProperty(): Property {
  return {
    id: crypto.randomUUID(),
    name: '',
    type: 'Flat',
    location: '',
    address: '',
    price: 0,
    area: 0,
    areaUnit: 'sq.ft.',
    bedrooms: 0,
    bathrooms: 0,
    floor: '',
    totalFloors: 0,
    ageYears: 0,
    parking: false,
    roadWidth: '',
    facilities: [],
    imageUrls: [],
    notes: '',
    downPayment: 0,
    interestRate: 8.5,
    tenureYears: 20,
    registrationPct: 1,
    stampDutyPct: 5,
    brokerage: 0,
    otherExpenses: 0,
    monthlyRent: 0,
    city: '',
    locality: '',
    projectName: '',
    builderName: '',
    possessionStatus: 'Unknown',
    reraNumber: '',
    registryStatus: 'Not verified',
    mapsLink: '',
    createdAt: new Date().toISOString(),
  };
}
