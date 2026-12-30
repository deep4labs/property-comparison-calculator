import { BedDouble, Bath, Building2, MapPin, Pencil, Trash2, Ruler } from 'lucide-react';
import type { Property } from '@/types';
import { DEMO_MODE } from '@/lib/demoMode';
import { formatCurrency } from '@/lib/format';
import { areaLabel, computeMetrics } from '@/lib/calculations';

interface Props {
  property: Property;
  index: number;
  onEdit: (p: Property) => void;
  onDelete: (id: string) => void;
  onView: (p: Property) => void;
}

export default function PropertyCard({ property: p, index, onEdit, onDelete, onView }: Props) {
  const m = computeMetrics(p);
  return (
    <div className="card overflow-hidden animate-fade-in-up" style={{ animationDelay: `${index * 60}ms` }}>
      {!DEMO_MODE && p.imageUrls[0] ? (
        <button
          type="button"
          onClick={() => onView(p)}
          className="block w-full text-left"
          aria-label={`View ${p.name || 'property'}`}
        >
          <img
            src={p.imageUrls[0]}
            alt={p.name || 'Property'}
            className="h-44 w-full object-cover"
            loading="lazy"
          />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => onView(p)}
          className="flex h-32 w-full items-center justify-center bg-navy-50 text-navy-300"
          aria-label={`View ${p.name || 'property'}`}
        >
          <Building2 size={40} strokeWidth={1.5} />
        </button>
      )}
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display font-bold text-navy-900 truncate">{p.name || 'Untitled Property'}</h3>
            <p className="flex items-center gap-1 text-sm text-slate-500 mt-0.5 truncate">
              <MapPin size={14} className="shrink-0 text-gold-600" />
              {p.location || 'Location not set'}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-navy-50 px-2.5 py-1 text-xs font-semibold text-navy-700">
            {p.type}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
          <span className="flex items-center gap-1.5">
            <Ruler size={15} className="text-gold-600" /> {areaLabel(p)}
          </span>
          {p.type !== 'Plot' && (
            <>
              <span className="flex items-center gap-1.5">
                <BedDouble size={15} className="text-gold-600" /> {p.bedrooms}
              </span>
              <span className="flex items-center gap-1.5">
                <Bath size={15} className="text-gold-600" /> {p.bathrooms}
              </span>
            </>
          )}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-navy-50/70 p-3">
          <div>
            <p className="text-xs text-slate-500">Price</p>
            <p className="font-display font-bold text-navy-900">{formatCurrency(p.price, true)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Per sq.ft.</p>
            <p className="font-display font-bold text-gold-700">{formatCurrency(m.pricePerSqft)}</p>
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => onEdit(p)}
            className="btn-secondary flex-1 !py-2.5 text-sm"
          >
            <Pencil size={15} /> Edit
          </button>
          <button
            type="button"
            onClick={() => onDelete(p.id)}
            className="btn-danger !py-2.5 text-sm"
            aria-label={`Delete ${p.name || 'property'}`}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
