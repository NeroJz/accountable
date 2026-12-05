/** Shared pieces for mockup C. */

const TYPE_COLORS = {
  call: ['rgba(17,138,178,.12)', '#118AB2'],
  email: ['rgba(247,140,107,.16)', '#C4583A'],
  note: ['rgba(255,193,69,.22)', '#A87700'],
  stage: ['rgba(6,214,160,.16)', '#04A57B'],
};

function rail(current) {
  const items = [['dashboard', 'Home'], ['pipeline', 'Pipeline'], ['deals', 'Deals'], ['contacts', 'Contacts'], ['orgs', 'Orgs']];
  return `<div class="mark">A</div>` + items.map(([k, l]) => `<div class="it ${k === current ? 'on' : ''}">${icon(k, 20)}<span style="color:#073B4C">${l}</span></div>`).join('');
}

function tag(s) {
  return `<span class="tag" style="background:${s.color};color:${s.ink}">${s.name}</span>`;
}

/** A donut of open value by stage, with the total in the middle. */
function donut(size = 176) {
  const tots = OPEN.map((s) => ({ s, t: stageTotals(s.key) }));
  const total = tots.reduce((a, x) => a + x.t.value, 0);
  const r = size / 2 - 16, c = 2 * Math.PI * r, gap = 4;
  let off = 0, arcs = '';
  tots.forEach(({ s, t }) => {
    const len = (t.value / total) * c;
    arcs += `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${s.color}" stroke-width="24" stroke-dasharray="${len - gap} ${c - len + gap}" stroke-dashoffset="${-off}" transform="rotate(-90 ${size / 2} ${size / 2})"/>`;
    off += len;
  });
  const open = openTotals();
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${arcs}
    <text x="50%" y="46%" text-anchor="middle" font-family="JetBrains Mono" font-weight="600" font-size="22" fill="#073B4C">${moneyK(open.value)}</text>
    <text x="50%" y="58%" text-anchor="middle" font-family="Instrument Sans" font-size="12" fill="rgba(7,59,76,.6)">open value</text>
    <text x="50%" y="68%" text-anchor="middle" font-family="JetBrains Mono" font-size="12" fill="#04A57B">${moneyK(open.expected)} exp.</text></svg>`;
}

function donutLegend() {
  return OPEN.map((s) => {
    const t = stageTotals(s.key);
    return `<div><i style="background:${s.color}"></i><span><b>${s.name}</b> <span class="muted small">${t.count}</span><small>Expected <span class="mono">${money(t.expected)}</span></small></span><span class="mono">${money(t.value)}</span></div>`;
  }).join('');
}

/** A classic funnel: stacked trapezoids narrowing by value. */
function classicFunnel(w = 560, h = 260) {
  const max = FUNNEL[0].value, lh = h / FUNNEL.length, cx = 170, half = 150;
  let s = '';
  FUNNEL.forEach((f, i) => {
    const wTop = (f.value / max) * half;
    const next = FUNNEL[i + 1] ? (FUNNEL[i + 1].value / max) * half : wTop * 0.92;
    const y = i * lh;
    s += `<path d="M${cx - wTop},${y + 2} L${cx + wTop},${y + 2} L${cx + next},${y + lh - 2} L${cx - next},${y + lh - 2} Z" fill="${f.stage.color}"/>`;
    s += `<text x="${cx}" y="${y + lh / 2 + 4}" text-anchor="middle" font-family="JetBrains Mono" font-weight="600" font-size="12" fill="${f.stage.ink}">${moneyK(f.value)}</text>`;
    s += `<text x="${cx + half + 24}" y="${y + lh / 2 - 2}" font-family="Instrument Sans" font-weight="600" font-size="13" fill="#073B4C">${f.stage.name}</text>`;
    const pct = i ? `${Math.round((f.value / FUNNEL[i - 1].value) * 100)}% of ${FUNNEL[i - 1].stage.name}` : 'Every deal starts here';
    s += `<text x="${cx + half + 24}" y="${y + lh / 2 + 14}" font-family="Instrument Sans" font-size="11" fill="rgba(7,59,76,.6)">${pct}</text>`;
  });
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}">${s}</svg>`;
}

function tasks(over) {
  return FOLLOW_UPS.filter((f) => f.overdue === over).map((f) => `<div class="task ${over ? 'over' : ''}"><span class="box"></span><div><b>${f.text}</b><a>${f.link}</a></div><span class="d">${f.due}</span></div>`).join('');
}

function activity() {
  return RECENT.map((r) => {
    const [bg, fg] = TYPE_COLORS[r.type];
    const body = r.type === 'stage'
      ? `<div><b>${r.link}</b><div style="display:flex;gap:5px;align-items:center;margin:3px 0">${tag(stage(r.from))}${icon('stage', 11)}${tag(stage(r.to))}</div><span class="w">${r.when}</span></div>`
      : `<div><b>${r.text}</b><div><a>${r.link}</a> <span class="w">· ${r.when}</span></div></div>`;
    return `<div class="act"><span class="ico" style="background:${bg};color:${fg}">${icon(r.type, 14)}</span>${body}</div>`;
  }).join('');
}

/** A small ring showing the probability of close. */
function ring(p, color, size = 34) {
  const r = size / 2 - 3, c = 2 * Math.PI * r;
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgba(7,59,76,.1)" stroke-width="4"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(p / 100) * c} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    <text x="50%" y="55%" text-anchor="middle" font-family="JetBrains Mono" font-size="9" font-weight="600" fill="#073B4C">${p}</text></svg>`;
}

function card(d, s, extra = '') {
  return `<div class="card ${d.late ? 'late' : ''} ${extra}"><h3>${d.name}</h3>${ring(d.prob, s.color)}<span class="org">${d.org}</span>
    <div class="foot"><span class="val">${money(d.value)}</span><span class="dt">${d.late ? 'Late · ' + day(d.close).slice(0, -5) : day(d.close).replace(/ 20(\d\d)$/, " '$1")}</span></div></div>`;
}
