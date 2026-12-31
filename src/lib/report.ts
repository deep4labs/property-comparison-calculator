import { decisionComparison, decisionOf, GROUP_LABELS, LEGAL_CHECKS, investmentMetrics, type Group, type Profile } from './buyerDecision';
import { formatCurrency, formatPct } from '@/lib/format';
import { DEMO_MODE } from '@/lib/demoMode';
import { areaLabel, type ScoredProperty } from '@/lib/calculations';
import type { Property } from '@/types';

// Opens a print dialog pre-filled with a branded Agyan360 comparison report.
// Users save it as PDF from the dialog (or share/print to PDF on mobile).
export function generateReport(
  scored: ScoredProperty[],
  priorities: Record<string, number>,
  best: Property | undefined,
  decisionWeights?: Record<Group,number>,
  profile?: Profile
): void {
  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) {
    window.alert('Please allow pop-ups to open the PDF report.');
    return;
  }
  const date = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const bestName = best?.name || '—';

  const detailSections = scored
    .map(
      ({ property: p, metrics: m }, i) => `
    <section class="card">
      <h3>${i + 1}. ${esc(p.name || 'Untitled Property')}</h3>
      <table>
        <tr><th>Property Type</th><td>${esc(p.type)}</td></tr>
        <tr><th>Location</th><td>${esc(p.location)}</td></tr>
        <tr><th>Address</th><td>${esc(p.address)}</td></tr>
        <tr><th>Total Price</th><td>${formatCurrency(p.price)}</td></tr>
        <tr><th>Area</th><td>${areaLabel(p)}</td></tr>
        <tr><th>Price / sq.ft.</th><td>${formatCurrency(m.pricePerSqft)}</td></tr>
        <tr><th>Bedrooms / Bathrooms</th><td>${p.type === 'Plot' ? '—' : `${p.bedrooms} BHK / ${p.bathrooms} Bath`}</td></tr>
        <tr><th>Floor</th><td>${esc(p.floor || '—')} of ${p.totalFloors || '—'}</td></tr>
        <tr><th>Property Age</th><td>${p.ageYears} years</td></tr>
        <tr><th>Parking</th><td>${p.parking ? 'Available' : 'Not available'}</td></tr>
        <tr><th>Road Width</th><td>${esc(p.roadWidth || '—')}</td></tr>
        <tr><th>Nearby Facilities</th><td>${esc(p.facilities.join(', ') || '—')}</td></tr>
        <tr><th>Down Payment</th><td>${formatCurrency(p.downPayment)}</td></tr>
        <tr><th>Loan Amount</th><td>${formatCurrency(m.loanAmount)}</td></tr>
        <tr><th>Interest Rate / Tenure</th><td>${p.interestRate}% p.a. / ${p.tenureYears} years</td></tr>
        <tr><th>Monthly EMI (est.)</th><td>${formatCurrency(m.monthlyEmi)}</td></tr>
        <tr><th>Total Interest (est.)</th><td>${formatCurrency(m.totalInterest)}</td></tr>
        <tr><th>Registration Charges</th><td>${formatCurrency(m.registrationAmt)} (${p.registrationPct}%)</td></tr>
        <tr><th>Stamp Duty</th><td>${formatCurrency(m.stampDutyAmt)} (${p.stampDutyPct}%)</td></tr>
        <tr><th>Brokerage</th><td>${formatCurrency(p.brokerage)}</td></tr>
        <tr><th>Other Expenses</th><td>${formatCurrency(p.otherExpenses)}</td></tr>
        <tr><th>Total Acquisition Cost (est.)</th><td><b>${formatCurrency(m.totalAcquisitionCost)}</b></td></tr>
        <tr><th>Monthly Rental Income (est.)</th><td>${formatCurrency(m.monthlyRent)}</td></tr>
        <tr><th>Annual Rental Yield (est.)</th><td>${formatPct(m.rentalYieldPct)}</td></tr>
        <tr><th>Match Score</th><td><b>${Math.round(scored[i].totalScore)}/100</b></td></tr>
        <tr><th>Notes</th><td>${esc(p.notes || '—')}</td></tr>
      </table>
    </section>`
    )
    .join('');

  const comparisonRows = [
    { label: 'Total Price', cells: scored.map(({ property }) => formatCurrency(property.price)) },
    { label: 'Area', cells: scored.map(({ property }) => areaLabel(property)) },
    { label: 'Price / sq.ft.', cells: scored.map(({ metrics }) => formatCurrency(metrics.pricePerSqft)) },
    { label: 'Total Acquisition Cost', cells: scored.map(({ metrics }) => formatCurrency(metrics.totalAcquisitionCost)) },
    { label: 'Monthly EMI', cells: scored.map(({ metrics }) => formatCurrency(metrics.monthlyEmi)) },
    { label: 'Total Interest', cells: scored.map(({ metrics }) => formatCurrency(metrics.totalInterest)) },
    { label: 'Rental Yield', cells: scored.map(({ metrics }) => formatPct(metrics.rentalYieldPct)) },
    { label: 'Match Score', cells: scored.map((s) => `${Math.round(s.totalScore)}/100`) },
  ]
    .map(
      ({ label, cells }) =>
        `<tr><th>${label}</th>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`
    )
    .join('');

  const priorityList = Object.entries(priorities)
    .filter(([, w]) => w > 0)
    .map(([k, w]) => `${labelFor(k)} (${w})`)
    .join(', ');

  const decisionReport = decisionWeights ? (() => {
    const r=decisionComparison(scored.map(s=>s.property),decisionWeights);
    const fmt=(v:number|null,asMoney=false)=>v===null?'Unknown':asMoney?formatCurrency(v):formatPct(v);
    const tableRow=(label:string,values:string[])=>`<tr><th>${esc(label)}</th>${values.map(x=>'<td>'+esc(x)+'</td>').join('')}</tr>`;
    const dataRows=r.rows.map(row=>tableRow(row.label,row.values.map(v=>v===null?'Unknown':String(Math.round(v*100)/100)))).join('');
    const groups=Object.keys(GROUP_LABELS) as Group[];
    const groupRows=groups.map(g=>tableRow(GROUP_LABELS[g]+' ('+decisionWeights[g]+' pts)',r.scored.map(x=>x.groupScores[g]===null?'Unknown':Math.round(x.groupScores[g]!)+'/100'))).join('');
    return `<h2>Buyer decision priorities — ${profile==='investment'?'Rental / investment':'Own residence'}</h2><p class="note">${r.commonCount}/${r.totalCount} shared criteria, ${Math.round(r.coverage)}% priority weight represented. Provisional scores only. Unknown inputs excluded for all properties.</p><table class="comparison"><tr><th>Parameter</th>${r.scored.map(s=>'<th>'+esc(s.property.name)+'</th>').join('')}</tr>${tableRow('Gross yield on all-in cost',r.scored.map(s=>fmt(investmentMetrics(s.property).gross)))}${tableRow('Net operating yield',r.scored.map(s=>fmt(investmentMetrics(s.property).netYield)))}${tableRow('Annual net operating income',r.scored.map(s=>fmt(investmentMetrics(s.property).annualNet,true)))}${tableRow('Monthly cash flow after EMI',r.scored.map(s=>fmt(investmentMetrics(s.property).monthlyCashflow,true)))}${dataRows}${groupRows}${tableRow('Provisional buyer fit',r.scored.map(x=>x.score===null?'Unknown':Math.round(x.score)+'/100'))}</table><h2>Legal due diligence — document checklist</h2><p class="note">No litigation or title verdict. Review papers with independent qualified counsel; user-entered references are not independently verified.</p>${LEGAL_CHECKS.map(f=>`<section class="card"><h3>${esc(f.label)}</h3><p>${esc(f.papers)}</p>${f.links.map(([label,url])=>`<p><a href="${esc(url)}">${esc(label)}</a></p>`).join('')}${r.scored.map(s=>{const x=decisionOf(s.property).references?.[f.key];return `<p>${esc(s.property.name)}: ${x?.reviewed?'User noted review':'Not reviewed'} ${esc(x?.reference||'')} ${esc(x?.checkedOn||'')}</p>`}).join('')}</section>`).join('')}<h2>Input references</h2>${r.scored.map(s=>`<p>${esc(s.property.name)} — Rent basis: ${esc(decisionOf(s.property).rentBasis||'Unknown')}; measurement basis: ${esc(decisionOf(s.property).measurementBasis||'Unknown')}</p>`).join('')}`;
  })() : '';

  win.document.write(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Agyan360 Property Comparison Report</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Georgia, serif; color: #1a1a2e; padding: 32px 28px; }
  .brand { display: flex; align-items: baseline; gap: 10px; border-bottom: 3px solid #B88635; padding-bottom: 12px; margin-bottom: 20px; }
  .brand h1 { font-size: 24px; color: #14284B; letter-spacing: -0.5px; }
  .brand span { color: #B88635; font-size: 24px; font-weight: bold; }
  .brand small { display: block; color: #666; font-size: 11px; margin-top: 2px; }
  h2 { font-size: 17px; color: #14284B; margin: 24px 0 10px; padding-left: 10px; border-left: 4px solid #B88635; }
  h3 { font-size: 14px; color: #14284B; margin-bottom: 8px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 11px; }
  th, td { border: 1px solid #d9dde5; padding: 5px 8px; text-align: left; }
  th { background: #f0f3f8; color: #14284B; width: 34%; }
  .comparison th { width: 22%; }
  .card { border: 1px solid #e0e4eb; border-radius: 6px; padding: 14px; margin-bottom: 16px; page-break-inside: avoid; }
  .winner { background: #fbf7ee; border-left: 4px solid #B88635; padding: 10px 14px; margin-bottom: 14px; font-size: 12px; }
  .note { font-size: 10px; color: #555; font-style: italic; margin: 8px 0 16px; }
  .disclaimer { font-size: 9px; color: #777; margin-top: 20px; border-top: 1px solid #ddd; padding-top: 10px; }
  .meta { font-size: 10px; color: #666; margin-bottom: 6px; }
  footer { margin-top: 24px; font-size: 10px; color: #888; text-align: center; }
</style>
</head>
<body>
  <div class="brand">
    <h1>Agyan<span>360</span></h1>
    <small>Property Comparison Calculator &mdash; Compare Properties. Calculate Value. Make Better Decisions.</small>
  </div>
  ${DEMO_MODE ? '<p class="meta"><b>CLIENT DEMO — fictitious sample figures only</b></p>' : ''}
  <p class="meta">Report generated on: <b>${date}</b></p>
  <p class="meta">Properties compared: <b>${scored.length}</b> &nbsp;|&nbsp; Priorities used: ${esc(priorityList || 'Default weighting')}</p>

  <h2>Basic financial comparison</h2>
  <div class="winner">
    Based on the selected priorities, <b>${esc(bestName)}</b> scores highest with a match
    score of <b>${best ? Math.round(scored.find((s) => s.property.id === best.id)?.totalScore ?? 0) : 0}/100</b>.
    This is a basic numeric comparison based only on the figures entered, not a legal or financial endorsement.
  </div>

  <h2>Comparison Table</h2>
  <table class="comparison">
    <tr><th>Metric</th>${scored.map(({ property }, i) => `<th>${esc(property.name || `Property ${i + 1}`)}</th>`).join('')}</tr>
    ${comparisonRows}
  </table>

  ${decisionReport}
  <h2>Property Details</h2>
  ${detailSections}

  <div class="note">Note: EMI, taxes, stamp duty, registration and all other figures shown are estimates
  based on the values entered by the user. Actual costs, loan terms and rental income may vary. This report
  is a calculation aid only.</div>
  <div class="disclaimer">Disclaimer: This report does not constitute a legal verification, valuation
  certificate, or recommendation to purchase any property. Always independently verify title documents,
  approvals and other details with qualified professionals before making any purchase decision.</div>
  <footer>Generated by Agyan360 Property Comparison Calculator &bull; ${date}</footer>
</body>
</html>`);
  win.document.close();
  // Print from the opener, avoiding CSP-blocked inline scripts.
  window.setTimeout(() => { if (!win.closed) { win.focus(); win.print(); } }, 250);
}

function labelFor(key: string): string {
  const map: Record<string, string> = {
    lowestPrice: 'Lowest Price',
    bestPricePerArea: 'Best Price per Area',
    largestArea: 'Largest Area',
    bestAmenities: 'Best Amenities',
    lowestEmi: 'Lowest EMI',
    bestRentalYield: 'Best Rental Yield',
  };
  return map[key] || key;
}

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
