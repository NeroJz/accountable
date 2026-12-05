/** Shared pieces for mockup B. */

const PIN = { call: '#118AB2', email: '#F78C6B', note: '#FFC145', stage: '#06D6A0' };

function topbar(current) {
  const items = [['dashboard', 'Dashboard'], ['pipeline', 'Pipeline'], ['deals', 'Deals'], ['contacts', 'Contacts'], ['orgs', 'Organizations']];
  return `<div class="brand"><span class="mark"></span>Accountable</div>
    <div class="tabs">${items.map(([k, l]) => `<div class="tab ${k === current ? 'on' : ''}">${l}</div>`).join('')}</div>
    <div class="search">${icon('search', 15)}Search everything</div>
    <button class="btn primary">${icon('plus', 15)}Add deal</button>`;
}

function tag(s) {
  return `<span class="tag" style="background:${s.color};color:${s.ink}">${s.name}</span>`;
}

/** A flowing funnel: a bar per stage, joined by soft bands. */
function flowFunnel(w = 620, h = 250) {
  const max = FUNNEL[0].value;
  const n = FUNNEL.length, bw = 64, gap = (w - n * bw) / (n - 1), top = 40, ah = h - top - 34;
  const geo = FUNNEL.map((f, i) => {
    const bh = (f.value / max) * ah;
    return { x: i * (bw + gap), y: top + (ah - bh) / 2, bh, f };
  });
  let s = '';
  geo.forEach((g, i) => {
    if (i) {
      const p = geo[i - 1];
      s += `<path d="M${p.x + bw},${p.y} C${p.x + bw + gap / 2},${p.y} ${g.x - gap / 2},${g.y} ${g.x},${g.y} L${g.x},${g.y + g.bh} C${g.x - gap / 2},${g.y + g.bh} ${p.x + bw + gap / 2},${p.y + p.bh} ${p.x + bw},${p.y + p.bh} Z" fill="${g.f.stage.color}" opacity=".18"/>`;
      s += `<text x="${p.x + bw + gap / 2}" y="${top + ah / 2 + 4}" text-anchor="middle" font-size="12" font-weight="600" fill="#073B4C">${Math.round((g.f.value / p.f.value) * 100)}%</text>`;
    }
    s += `<rect x="${g.x}" y="${g.y}" width="${bw}" height="${g.bh}" rx="10" fill="${g.f.stage.color}"/>`;
    s += `<text x="${g.x + bw / 2}" y="18" text-anchor="middle" font-size="12" font-family="Instrument Sans" font-weight="600" fill="#073B4C">${g.f.stage.name}</text>`;
    s += `<text x="${g.x + bw / 2}" y="${h - 8}" text-anchor="middle" font-size="12" fill="rgba(7,59,76,.7)">${moneyK(g.f.value)}</text>`;
  });
  return `<svg class="funnel-svg" viewBox="0 0 ${w} ${h}" width="100%" height="${h}">${s}</svg>`;
}

function followTile(f) {
  return `<div class="fu ${f.overdue ? 'over' : ''}"><div class="top"><span class="due">${icon('calendar', 13)}${f.overdue ? 'Overdue · ' : ''}${f.due}</span><span class="done">${icon('check', 13)}</span></div>
    <b>${f.text}</b><span class="small"><a>${f.link}</a></span></div>`;
}

function timeline() {
  return `<div class="tl">` + RECENT.map((r) => {
    const body = r.type === 'stage'
      ? `<div><b><a>${r.link}</a></b><div style="display:flex;gap:6px;align-items:center;margin-top:4px">${tag(stage(r.from))}${icon('stage', 12)}${tag(stage(r.to))}</div></div>`
      : `<div><b>${r.text}</b><div class="small muted">${r.type[0].toUpperCase() + r.type.slice(1)} · <a>${r.link}</a></div></div>`;
    return `<div class="tl-item"><span class="pin" style="background:${PIN[r.type]}"></span>${body}<span class="mono small muted" style="white-space:nowrap">${r.when}</span></div>`;
  }).join('') + `</div>`;
}

function card(d, s, extra = '') {
  return `<div class="card ${d.late ? 'late' : ''} ${extra}"><h3>${d.name}</h3><p class="org">${d.org}</p>
    <div class="row1"><span class="val">${money(d.value)}</span><span class="pct">${d.prob}%</span></div>
    <div class="bar"><div style="width:${Math.max(d.prob, 3)}%;background:${s.color}"></div></div>
    <div class="date"><span>${icon('calendar', 12)} ${day(d.close)}</span>${d.late ? '<span class="tag" style="background:#EF476F;color:#fff">Late</span>' : ''}</div></div>`;
}
