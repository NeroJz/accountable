/** Shared sample data and small SVG chart helpers for the Accountable mockups. Today is 5 Dec 2026. */

const STAGES = [
  { key: 'new', name: 'New', color: '#118AB2', ink: '#FFFFFF', prob: 10 },
  { key: 'qualified', name: 'Qualified', color: '#FFC145', ink: '#073B4C', prob: 25 },
  { key: 'proposal', name: 'Proposal', color: '#F78C6B', ink: '#073B4C', prob: 50 },
  { key: 'negotiation', name: 'Negotiation', color: '#0B6E8F', ink: '#FFFFFF', prob: 75 },
  { key: 'won', name: 'Won', color: '#06D6A0', ink: '#073B4C', prob: 100 },
  { key: 'lost', name: 'Lost', color: '#9CB1B7', ink: '#073B4C', prob: 0 },
];
const OPEN = STAGES.slice(0, 4);

const DEALS = [
  ['Branch kiosks', 'Northwind Credit Union', 'new', 52500, 10, '2027-04-08'],
  ['Warehouse sensor rollout', 'Brightline Logistics', 'new', 42000, 10, '2027-03-12'],
  ['Data warehouse audit', 'Ferro Manufacturing', 'new', 34000, 10, '2027-02-14'],
  ['Clinic scheduling pilot', 'Meridian Health', 'new', 27000, 10, '2027-03-30'],
  ['POS refresh', 'Harbor & Pine Retail', 'new', 18500, 10, '2027-02-20'],
  ['Guest Wi-Fi upgrade', 'Coastline Hotels', 'new', 12000, 10, '2027-01-28'],
  ['Fleet telematics', 'Brightline Logistics', 'qualified', 64000, 25, '2027-02-05'],
  ['Patient portal', 'Meridian Health', 'qualified', 46000, 25, '2026-11-28'],
  ['Line monitoring', 'Ferro Manufacturing', 'qualified', 41000, 25, '2027-03-03'],
  ['Loyalty app', 'Harbor & Pine Retail', 'qualified', 38000, 25, '2027-01-22'],
  ['Booking engine', 'Coastline Hotels', 'qualified', 25000, 25, '2027-01-15'],
  ['ERP integration', 'Ferro Manufacturing', 'proposal', 86000, 50, '2027-01-30'],
  ['Claims automation', 'Northwind Credit Union', 'proposal', 72000, 50, '2026-12-18'],
  ['Store analytics', 'Harbor & Pine Retail', 'proposal', 34000, 50, '2026-11-20'],
  ['Cloud migration', 'Atlas Software', 'proposal', 31000, 50, '2027-01-09'],
  ['Room service ordering', 'Coastline Hotels', 'proposal', 25000, 50, '2026-12-22'],
  ['Enterprise licence renewal', 'Atlas Software', 'negotiation', 68000, 75, '2026-12-15'],
  ['Telehealth bundle', 'Meridian Health', 'negotiation', 54000, 75, '2026-11-30'],
  ['Route optimiser', 'Brightline Logistics', 'negotiation', 36000, 75, '2026-12-20'],
  ['Fraud alerts', 'Northwind Credit Union', 'negotiation', 18000, 75, '2026-12-12'],
  ['Support plan', 'Atlas Software', 'won', 22000, 100, '2026-12-03'],
  ['Lab results feed', 'Meridian Health', 'won', 15000, 100, '2026-12-02'],
  ['Inventory sync', 'Harbor & Pine Retail', 'won', 14000, 100, '2026-12-02'],
  ['Shift planner', 'Coastline Hotels', 'won', 7000, 100, '2026-12-01'],
  ['Payments gateway', 'Northwind Credit Union', 'won', 48000, 100, '2026-11-26'],
  ['Dock scheduling', 'Brightline Logistics', 'lost', 29000, 0, '2026-11-24'],
  ['Kitchen displays', 'Coastline Hotels', 'lost', 16000, 0, '2026-11-12'],
  ['Shop floor tablets', 'Ferro Manufacturing', 'lost', 21000, 0, '2026-10-30'],
].map(([name, org, stage, value, prob, close]) => ({
  name, org, stage, value, prob, close,
  late: ['new', 'qualified', 'proposal', 'negotiation'].includes(stage) && close < '2026-12-05',
}));

/** Closed deals beyond the cards shown, so column totals match twelve months of history. */
const CLOSED_TOTALS = { won: { count: 53, value: 804000 }, lost: { count: 26, value: 512000 } };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const REVENUE = [42000, 38000, 55000, 61000, 49000, 72000, 68000, 84000, 77000, 96000, 104000, 58000];
const WON = [3, 2, 4, 4, 3, 5, 4, 6, 5, 6, 7, 4];
const LOST = [2, 3, 1, 2, 3, 2, 3, 2, 2, 3, 2, 1];
const FUNNEL = [
  { stage: STAGES[0], value: 2460000 },
  { stage: STAGES[1], value: 1780000 },
  { stage: STAGES[2], value: 1320000 },
  { stage: STAGES[3], value: 1045000 },
  { stage: STAGES[4], value: 804000 },
];

const FOLLOW_UPS = [
  { due: '28 Nov', overdue: true, text: 'Call Dana about telehealth pricing', link: 'Telehealth bundle', type: 'call' },
  { due: '1 Dec', overdue: true, text: 'Send revised proposal', link: 'Store analytics', type: 'email' },
  { due: '2 Dec', overdue: true, text: 'Check patient portal budget', link: 'Priya Raman', type: 'call' },
  { due: '4 Dec', overdue: true, text: 'Email contract draft', link: 'Enterprise licence renewal', type: 'email' },
  { due: '8 Dec', overdue: false, text: 'Confirm demo date', link: 'Fleet telematics', type: 'call' },
  { due: '9 Dec', overdue: false, text: 'Follow up on kiosk RFP', link: 'Marcus Bell', type: 'email' },
  { due: '9 Dec', overdue: false, text: 'Book site visit', link: 'Lena Kovacs', type: 'note' },
  { due: '10 Dec', overdue: false, text: 'Send case study', link: 'Booking engine', type: 'email' },
  { due: '11 Dec', overdue: false, text: 'Review contract redlines', link: 'Claims automation', type: 'note' },
  { due: '12 Dec', overdue: false, text: 'Intro call with new CFO', link: 'Tom Ashby', type: 'call' },
];

const RECENT = [
  { type: 'stage', when: '3 Dec, 16:20', text: 'Moved from Negotiation to Won', link: 'Support plan', from: 'negotiation', to: 'won' },
  { type: 'call', when: '3 Dec, 11:05', text: 'Budget approved for Q1', link: 'Priya Raman' },
  { type: 'email', when: '2 Dec, 15:40', text: 'Sent proposal to Lena Kovacs', link: 'ERP integration' },
  { type: 'stage', when: '2 Dec, 14:10', text: 'Moved from Negotiation to Won', link: 'Inventory sync', from: 'negotiation', to: 'won' },
  { type: 'stage', when: '2 Dec, 09:30', text: 'Moved from Negotiation to Won', link: 'Lab results feed', from: 'negotiation', to: 'won' },
  { type: 'note', when: '1 Dec, 17:00', text: 'Wants a two-branch pilot first', link: 'Marcus Bell' },
  { type: 'stage', when: '1 Dec, 10:15', text: 'Moved from Qualified to Proposal', link: 'Claims automation', from: 'qualified', to: 'proposal' },
  { type: 'stage', when: '1 Dec, 09:00', text: 'Moved from Negotiation to Won', link: 'Shift planner', from: 'negotiation', to: 'won' },
  { type: 'call', when: '30 Nov, 13:30', text: 'Discovery call with IT team', link: 'Coastline Hotels' },
  { type: 'email', when: '29 Nov, 10:45', text: 'Followed up on pricing', link: 'Telehealth bundle' },
];

const ICONS = {
  call: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  email: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  note: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5z"/><path d="M14 2v6h6M16 13H8M16 17H8"/>',
  stage: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  pipeline: '<rect x="3" y="3" width="5" height="18" rx="1"/><rect x="10" y="3" width="5" height="12" rx="1"/><rect x="17" y="3" width="4" height="8" rx="1"/>',
  deals: '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2"/>',
  contacts: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  orgs: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18zM6 12H4a2 2 0 0 0-2 2v8h4M18 9h2a2 2 0 0 1 2 2v11h-4M10 6h4M10 10h4M10 14h4M10 18h4"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  up: '<path d="m7 17 10-10M7 7h10v10"/>',
  down: '<path d="m7 7 10 10M17 7v10H7"/>',
};

/** Return an inline Lucide-style icon. */
function icon(name, size = 16, stroke = 'currentColor', width = 2) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;
}

/** Format whole dollars, such as $824,000. */
function money(n) {
  return '$' + Math.round(n).toLocaleString('en-US');
}

/** Format dollars compactly for charts, such as $824k or $2.46M. */
function moneyK(n) {
  if (n >= 1e6) return '$' + (n / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M';
  return '$' + Math.round(n / 1000) + 'k';
}

/** Format an ISO date as 5 Dec 2026. */
function day(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

function stage(key) {
  return STAGES.find((s) => s.key === key);
}

/** Count, value and expected revenue of the deals at a stage. */
function stageTotals(key) {
  if (CLOSED_TOTALS[key]) {
    const t = CLOSED_TOTALS[key];
    return { count: t.count, value: t.value, expected: key === 'won' ? t.value : 0 };
  }
  const ds = DEALS.filter((d) => d.stage === key);
  return {
    count: ds.length,
    value: ds.reduce((a, d) => a + d.value, 0),
    expected: ds.reduce((a, d) => a + (d.value * d.prob) / 100, 0),
  };
}

function openTotals() {
  return OPEN.map((s) => stageTotals(s.key)).reduce(
    (a, t) => ({ count: a.count + t.count, value: a.value + t.value, expected: a.expected + t.expected }),
    { count: 0, value: 0, expected: 0 },
  );
}

function niceMax(v, step) {
  return Math.ceil(v / step) * step;
}

/** A smooth line chart with a faint area fill, as an SVG string. */
function lineChart({
  w = 640, h = 240, values = REVENUE, labels = MONTHS, color = '#06D6A0', line = color,
  text = 'rgba(7,59,76,.55)', grid = 'rgba(7,59,76,.08)', fill = 0.22, id = 'lc', dot = '#FFFFFF',
  step = 25000, highlight = values.length - 2, font = 'JetBrains Mono', tipBg = '#073B4C', tipInk = '#FFFFFF',
}) {
  const p = { l: 52, r: 18, t: 18, b: 30 };
  const max = niceMax(Math.max(...values), step);
  const x = (i) => p.l + (i * (w - p.l - p.r)) / (values.length - 1);
  const y = (v) => p.t + (h - p.t - p.b) * (1 - v / max);
  let g = '';
  for (let v = 0; v <= max; v += step * 2) {
    g += `<line x1="${p.l}" x2="${w - p.r}" y1="${y(v)}" y2="${y(v)}" stroke="${grid}"/>`;
    g += `<text x="${p.l - 10}" y="${y(v) + 4}" text-anchor="end" font-size="11" font-family="${font}" fill="${text}">${moneyK(v)}</text>`;
  }
  let d = `M${x(0)},${y(values[0])}`;
  for (let i = 1; i < values.length; i++) {
    const x0 = x(i - 1), x1 = x(i), mx = (x0 + x1) / 2;
    d += ` C${mx},${y(values[i - 1])} ${mx},${y(values[i])} ${x1},${y(values[i])}`;
  }
  const area = `${d} L${x(values.length - 1)},${y(0)} L${x(0)},${y(0)} Z`;
  const lbl = labels.map((m, i) => `<text x="${x(i)}" y="${h - 8}" text-anchor="middle" font-size="11" font-family="${font}" fill="${text}">${m}</text>`).join('');
  const dots = values.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="${i === highlight ? 6 : 3}" fill="${i === highlight ? line : dot}" stroke="${line}" stroke-width="2"/>`).join('');
  const hv = values[highlight];
  const tip = `<g transform="translate(${x(highlight)},${y(hv) - 16})"><rect x="-44" y="-26" width="88" height="24" rx="8" fill="${tipBg}"/><text y="-9" text-anchor="middle" font-size="12" font-family="${font}" fill="${tipInk}">${money(hv)}</text></g>`;
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" preserveAspectRatio="none">
    <defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="${fill}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    ${g}<path d="${area}" fill="url(#${id})"/><path d="${d}" fill="none" stroke="${line}" stroke-width="3" stroke-linecap="round"/>${dots}${lbl}${tip}</svg>`;
}

/** Grouped bars of deals won and lost per month, as an SVG string. */
function barChart({
  w = 640, h = 240, a = WON, b = LOST, ca = '#06D6A0', cb = '#9CB1B7', labels = MONTHS,
  text = 'rgba(7,59,76,.55)', grid = 'rgba(7,59,76,.08)', font = 'JetBrains Mono', radius = 4,
}) {
  const p = { l: 32, r: 10, t: 14, b: 30 };
  const max = niceMax(Math.max(...a, ...b), 2);
  const bw = (w - p.l - p.r) / a.length;
  const barW = Math.min(14, bw * 0.3);
  const y = (v) => p.t + (h - p.t - p.b) * (1 - v / max);
  let s = '';
  for (let v = 0; v <= max; v += 2) {
    s += `<line x1="${p.l}" x2="${w - p.r}" y1="${y(v)}" y2="${y(v)}" stroke="${grid}"/>`;
    s += `<text x="${p.l - 10}" y="${y(v) + 4}" text-anchor="end" font-size="11" font-family="${font}" fill="${text}">${v}</text>`;
  }
  a.forEach((v, i) => {
    const cx = p.l + bw * i + bw / 2;
    s += `<rect x="${cx - barW - 1.5}" y="${y(v)}" width="${barW}" height="${y(0) - y(v)}" rx="${radius}" fill="${ca}"/>`;
    s += `<rect x="${cx + 1.5}" y="${y(b[i])}" width="${barW}" height="${y(0) - y(b[i])}" rx="${radius}" fill="${cb}"/>`;
    s += `<text x="${cx}" y="${h - 8}" text-anchor="middle" font-size="11" font-family="${font}" fill="${text}">${labels[i]}</text>`;
  });
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" preserveAspectRatio="none">${s}</svg>`;
}

/** A small sparkline, as an SVG string. */
function sparkline(values, color, w = 110, h = 36) {
  const max = Math.max(...values), min = Math.min(...values);
  const x = (i) => (i * w) / (values.length - 1);
  const y = (v) => 3 + (h - 6) * (1 - (v - min) / (max - min || 1));
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ');
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

/** Fill every element with data-fill="name" from the given renderers. */
function fill(renderers) {
  document.querySelectorAll('[data-fill]').forEach((el) => {
    el.innerHTML = renderers[el.dataset.fill]();
  });
}
