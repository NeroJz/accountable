/** Shared pieces for mockup A. */

const TYPE_COLORS = {
  call: ['rgba(17,138,178,.12)', '#118AB2'],
  email: ['rgba(247,140,107,.16)', '#C4583A'],
  note: ['rgba(255,193,69,.2)', '#A87700'],
  stage: ['rgba(6,214,160,.16)', '#04A57B'],
};

function nav(current) {
  const items = [['dashboard', 'Dashboard'], ['pipeline', 'Pipeline'], ['deals', 'Deals'], ['contacts', 'Contacts'], ['orgs', 'Organizations']];
  return `<div class="brand"><span class="mark">A</span>Accountable</div>` +
    items.map(([k, l]) => `<div class="nav ${k === current ? 'on' : ''}">${icon(k, 18)}${l}</div>`).join('') +
    `<div class="foot">Sales CRM</div>`;
}

function typeIcon(type) {
  const [bg, fg] = TYPE_COLORS[type];
  return `<span class="ico" style="background:${bg};color:${fg}">${icon(type, 15)}</span>`;
}

function tag(s) {
  return `<span class="tag" style="background:${s.color};color:${s.ink}">${s.name}</span>`;
}

function funnel() {
  const max = FUNNEL[0].value;
  return `<div class="funnel">` + FUNNEL.map((f, i) => {
    const conv = i ? `<div class="f-conv">${Math.round((f.value / FUNNEL[i - 1].value) * 100)}% move on</div>` : '';
    return `${conv}<div class="f-row"><span>${f.stage.name}</span>
      <div class="f-bar" style="width:${(f.value / max) * 100}%;background:${f.stage.color};color:${f.stage.ink}">${moneyK(f.value)}</div>
      <span class="mono small muted" style="text-align:right">${Math.round((f.value / max) * 100)}% of New</span></div>`;
  }).join('') + `</div>`;
}

function followUps() {
  const row = (f) => `<div class="item">${typeIcon(f.type)}<div class="main"><b>${f.text}</b><div class="small muted">${f.type === 'note' ? 'Task' : f.type[0].toUpperCase() + f.type.slice(1)} · <a>${f.link}</a></div></div>
    <span class="due ${f.overdue ? 'over' : ''}">${f.due}</span><button class="done">${icon('check', 12)}Done</button></div>`;
  return `<div class="list"><p class="sub-head" style="color:#EF476F">Overdue</p>${FOLLOW_UPS.filter((f) => f.overdue).map(row).join('')}
    <p class="sub-head" style="margin-top:10px">Next 7 days</p>${FOLLOW_UPS.filter((f) => !f.overdue).map(row).join('')}</div>`;
}

function recent() {
  return `<div class="list">` + RECENT.map((r) => {
    const body = r.type === 'stage'
      ? `<b><a>${r.link}</a></b><div class="small" style="display:flex;gap:6px;align-items:center;margin-top:3px">${tag(stage(r.from))}${icon('stage', 12)}${tag(stage(r.to))}</div>`
      : `<b>${r.text}</b><div class="small muted"><a>${r.link}</a></div>`;
    return `<div class="item">${typeIcon(r.type)}<div class="main">${body}</div><span class="mono small muted">${r.when}</span></div>`;
  }).join('') + `</div>`;
}

function card(d, extra = '') {
  return `<div class="card ${extra}"><h3>${d.name}</h3><p class="org">${d.org}</p>
    <div style="display:flex;justify-content:space-between;align-items:center"><span class="val">${money(d.value)}</span>${d.late ? '<span class="tag" style="background:#EF476F;color:#fff">Late</span>' : ''}</div>
    <div class="meta"><span>${d.prob}%</span><span class="${d.late ? 'late' : ''}">${day(d.close)}</span></div></div>`;
}
