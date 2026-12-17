export function formatCurrency(n: number, compact = false): string {
  if (!isFinite(n) || n === 0) return compact ? '—' : '₹0';
  if (compact) {
    const abs = Math.abs(n);
    if (abs >= 1e7) return `₹${trim(n / 1e7)} Cr`;
    if (abs >= 1e5) return `₹${trim(n / 1e5)} L`;
    if (abs >= 1e3) return `₹${trim(n / 1e3)} K`;
  }
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

function trim(v: number): string {
  return (Math.round(v * 100) / 100).toString();
}

export function formatNumber(n: number): string {
  return n.toLocaleString('en-IN');
}

export function formatPct(n: number): string {
  if (!isFinite(n) || n === 0) return '—';
  return `${(Math.round(n * 100) / 100).toFixed(2)}%`;
}
