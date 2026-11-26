/* Industry Hub App — UI, router, modules, AI matching. */
'use strict';
const A = { user: null, co: null, lang: 'uz' };
const LANGS = ['uz', 'en', 'ru'];
const LI = { uz: 0, en: 1, ru: 2 };
function t(k, p) { const r = T[k]; let s = r ? (r[LI[A.lang]] || r[1]) : k; if (p) s = s.replace(/\{(\w+)\}/g, (m, x) => (p[x] != null ? p[x] : '')); return s; }
const has = k => !!T[k];
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (q, r = document) => r.querySelector(q);
const $$ = (q, r = document) => Array.from(r.querySelectorAll(q));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const loc = () => ({ uz: 'uz-UZ', en: 'en-GB', ru: 'ru-RU' }[A.lang]);
const num = n => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 }).replace(/,/g, ' ');
const money = (n, cur) => (cur === 'UZS' ? num(n) + ' ' + t('c.sum') : '$' + num(n));
const ago = iso => { const d = (Date.now() - new Date(iso)) / 60000; if (d < 1) return t('c.now'); if (d < 60) return t('c.min', { n: Math.round(d) }); if (d < 1440) return t('c.hour', { n: Math.round(d / 60) }); return new Date(iso).toLocaleDateString(loc(), { day: '2-digit', month: 'short' }); };
function go(h) { if (location.hash === h) render(); else location.hash = h; }
function errMsg(e) { const k = 'e.' + (e && e.message); return has(k) ? t(k) : t('e.generic'); }
function toast(m, type = 'ok') { const box = $('#toasts'); while (box.children.length > 1) box.firstChild.remove(); const el = document.createElement('div'); el.className = 'toast ' + type; el.textContent = m; $('#toasts').append(el); setTimeout(() => el.classList.add('out'), 2600); setTimeout(() => el.remove(), 3000); }
async function busy(btn, fn) { if (btn && btn.disabled) return; if (btn) { btn.disabled = true; btn.classList.add('ld'); } try { await sleep(220); await fn(); } catch (e) { if (!has('e.' + e.message)) console.error(e); toast(errMsg(e), 'err'); } finally { if (btn && btn.isConnected) { btn.disabled = false; btn.classList.remove('ld'); } } }
function sheet(title, body, ok, onOk, danger) {
  const w = document.createElement('div'); w.className = 'sheet-bg';
  w.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div><h3>${esc(title)}</h3><div class="sh-body">${body}</div>${ok ? `<div class="sh-act"><button class="btn ghost" data-x>${t('c.cancel')}</button><button class="btn ${danger ? 'danger' : 'pri'}" data-ok>${ok}</button></div>` : ''}</div>`;
  $('#app').append(w);
  w.addEventListener('click', e => { if (e.target === w || e.target.closest('[data-x]')) w.remove(); });
  const b = $('[data-ok]', w); if (b) b.onclick = () => busy(b, async () => { if ((await onOk(w)) !== false) w.remove(); });
  setTimeout(() => { const f = $('input,textarea,select', w); f && f.focus(); }, 50);
  return w;
}
const confirmS = (txt, fn) => sheet(t('c.confirm'), `<p>${esc(txt)}</p>`, t('c.yes'), fn, true);
function readImg(file, max) {
  return new Promise((res, rej) => {
    if (!/^image\//.test(file.type)) return rej(new Error('img')); if (file.size > 8e6) return rej(new Error('imgSize'));
    const fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .8)); }; im.onerror = () => rej(new Error('img')); im.src = fr.result; };
    fr.onerror = () => rej(new Error('img')); fr.readAsDataURL(file);
  });
}

// ---------------- modules ----------------
const F = { // field library
  name: { req: 1, min: 3 }, industry: { type: 'sel', req: 1, opts: () => CAT.industries.map(x => [x, t('ind.' + x)]) },
  price: { type: 'num', req: 1, min: 0 }, currency: { type: 'sel', req: 1, opts: () => CAT.currencies.map(x => [x, x]) },
  unit: { type: 'sel', req: 1, opts: () => CAT.units.map(x => [x, t('u.' + x)]) }, qty: { type: 'num', req: 1, min: 0 },
  moq: { type: 'num', min: 0 }, grade: {}, condition: { type: 'sel', req: 1, opts: () => CAT.conditions.map(x => [x, t('cond.' + x)]) },
  salary: { type: 'num', req: 1, min: 0 }, jobType: { type: 'sel', req: 1, opts: () => CAT.jobTypes.map(x => [x, t('jt.' + x)]) },
  profession: { req: 1, min: 3 }, experience: { type: 'num', req: 1, min: 0, max: 60 }, skills: { req: 1 },
  kind: { type: 'sel', req: 1, opts: () => [['offer', t('lk.offer')], ['request', t('lk.request')]] },
  vehicle: { type: 'sel', req: 1, opts: () => CAT.vehicles.map(x => [x, t('veh.' + x)]) }, from: { req: 1 }, to: { req: 1 },
  capacity: { type: 'num', req: 1, min: 0 }, description: { type: 'area', req: 1, min: 10 }, images: { type: 'imgs' },
  country: { type: 'sel', req: 1, opts: () => CAT.countries.map(x => [x, t('ct.' + x)]) }, city: { req: 1 },
};
const MODS = {
  products: { icon: '📦', color: '#0e7490', fields: ['name', 'industry', 'price', 'currency', 'unit', 'qty', 'moq', 'description', 'images', 'country', 'city'], act: 'buy' },
  materials: { icon: '🧱', color: '#a16207', fields: ['name', 'industry', 'grade', 'price', 'currency', 'unit', 'qty', 'description', 'images', 'country', 'city'], act: 'buy', compare: true },
  waste: { icon: '♻️', color: '#15803d', fields: ['name', 'industry', 'condition', 'price', 'currency', 'unit', 'qty', 'description', 'images', 'country', 'city'], act: 'pickup' },
  jobs: { icon: '💼', color: '#7c3aed', fields: ['name', 'industry', 'jobType', 'salary', 'currency', 'description', 'country', 'city'], act: 'apply' },
  specialists: { icon: '👷', color: '#0f766e', fields: ['name', 'profession', 'industry', 'experience', 'skills', 'salary', 'currency', 'description', 'country', 'city'], act: 'hire' },
  logistics: { icon: '🚚', color: '#be123c', fields: ['kind', 'name', 'industry', 'vehicle', 'from', 'to', 'capacity', 'price', 'currency', 'description', 'country', 'city'], act: 'ship' },
};
const MODKEYS = Object.keys(MODS);
function priceLine(m, x) {
  if (m === 'waste' && !Number(x.price)) return `<b class="free">${t('c.free')}</b>`;
  if (m === 'jobs') return `<b>${money(x.salary, x.currency)}</b> <small>/ ${t('c.month')}</small>`;
  if (m === 'specialists') return `<b>${money(x.salary, x.currency)}</b> <small>/ ${t('c.month')}</small>`;
  if (m === 'logistics') return `<b>${money(x.price, x.currency)}</b>`;
  return `<b>${money(x.price, x.currency)}</b> <small>/ ${t('u.' + x.unit)}</small>`;
}
function subLine(m, x) {
  if (m === 'jobs') return t('jt.' + x.jobType) + ' · ' + t('ind.' + x.industry);
  if (m === 'specialists') return esc(x.profession) + ' · ' + t('c.years', { n: x.experience });
  if (m === 'logistics') return `<span class="chip k-${x.kind}">${t('lk.' + x.kind)}</span> ${esc(x.from)} → ${esc(x.to)} · ${t('veh.' + x.vehicle)}`;
  if (m === 'waste') return t('cond.' + x.condition) + ' · ' + num(x.qty) + ' ' + t('u.' + x.unit);
  return t('ind.' + x.industry) + (x.qty ? ' · ' + num(x.qty) + ' ' + t('u.' + x.unit) : '');
}
const coName = id => { const c = DB.get('companies', id); return c ? c.name : ''; };
const badge = c => (c && c.verified ? '<span class="ver" title="STIR">✔</span>' : '');
function card(m, x, extra = '') {
  const c = DB.get('companies', x.companyId), img = x.images && x.images[0];
  return `<a class="card item" href="#/m/${m}/${x.id}">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : `<div class="ph" style="background:${MODS[m].color}">${MODS[m].icon}</div>`}
    <div class="it-b"><b class="ttl">${esc(x.name)}</b><small>${subLine(m, x)}</small><span class="pr">${priceLine(m, x)}</span>
    <small class="mut">${c ? esc(c.name) + ' ' + badge(c) : ''} · 📍 ${esc(x.city)}</small>${extra}</div></a>`;
}

// ---------------- form builder ----------------
function fieldHtml(n, v, mod) {
  const f = F[n] || {}, id = 'f_' + n;
  const lab = has(`f.${n}.${mod}`) ? t(`f.${n}.${mod}`) : t('f.' + n);
  const ex = has(`ex.${n}.${mod}`) ? t(`ex.${n}.${mod}`) : has('ex.' + n) ? t('ex.' + n) : '';
  const L = `<label for="${id}">${lab}${f.req ? ' <i class="req">*</i>' : ` <i class="opt">(${t('c.optional')})</i>`}</label>`;
  let inp;
  if (f.type === 'sel') inp = `<select id="${id}" name="${n}"><option value="">${t('c.choose')}</option>${f.opts().map(([a, b]) => `<option value="${esc(a)}" ${String(v) === String(a) ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
  else if (f.type === 'area') inp = `<textarea id="${id}" name="${n}" rows="3" placeholder="${esc(ex)}">${esc(v)}</textarea>`;
  else if (f.type === 'imgs') { const l = v || []; inp = `<div class="imgs">${l.map((s, i) => `<div class="th"><img src="${esc(s)}" alt=""><button type="button" data-rm="${i}" aria-label="${t('c.delete')}">✕</button></div>`).join('')}${l.length < 4 ? `<label class="th add">📷<input type="file" accept="image/*" multiple hidden data-img></label>` : ''}</div>`; }
  else inp = `<input id="${id}" name="${n}" ${f.type === 'num' ? 'type="number" inputmode="decimal" step="any"' : 'type="text"'} value="${esc(v)}" placeholder="${esc(ex)}">`;
  return `<div class="fld" data-f="${n}">${L}${inp}${ex && f.type !== 'sel' && f.type !== 'imgs' ? `<small class="ex">${t('c.example')}: ${esc(ex)}</small>` : ''}<small class="er"></small></div>`;
}
function readForm(form, names, data) {
  names.forEach(n => { const f = F[n] || {}; if (f.type === 'imgs') return; const el = $(`[name="${n}"]`, form); if (!el) return; data[n] = f.type === 'num' ? (el.value === '' ? '' : Number(el.value)) : el.value.trim(); });
  return data;
}
function validate(form, names, data, extra) {
  const errs = {};
  names.forEach(n => {
    const f = F[n] || {}, v = data[n];
    const empty = v === '' || v == null || (Array.isArray(v) && !v.length);
    if (empty) { if (f.req) errs[n] = f.type === 'sel' ? t('v.choose') : t('v.req'); return; }
    if (f.type === 'num' && (isNaN(v) || (f.min != null && v < f.min) || (f.max != null && v > f.max))) errs[n] = t('v.num');
    else if (f.min && f.type !== 'num' && String(v).length < f.min) errs[n] = t('v.min', { n: f.min });
  });
  if (extra) Object.assign(errs, extra(data));
  $$('.fld', form).forEach(el => { const e = errs[el.dataset.f]; el.classList.toggle('bad', !!e); $('.er', el).textContent = e || ''; });
  const first = Object.keys(errs)[0];
  if (first) { const el = $(`[data-f="${first}"]`, form); el && el.scrollIntoView({ block: 'center', behavior: 'smooth' }); toast(t('v.fix'), 'err'); return false; }
  return true;
}
function bindImgs(form, data, redraw) {
  form.addEventListener('change', async e => {
    if (!e.target.matches('[data-img]')) return;
    try { const cur = data.images || []; for (const f of Array.from(e.target.files).slice(0, 4 - cur.length)) cur.push(await readImg(f, 900)); data.images = cur; redraw(); }
    catch (err) { toast(errMsg(err), 'err'); }
  });
  form.addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) { data.images.splice(+b.dataset.rm, 1); redraw(); } });
}

// ---------------- layout & router ----------------
const R = [];
const route = (p, fn, o = {}) => { const ks = []; R.push({ re: new RegExp('^' + p.replace(/:(\w+)/g, (m, k) => { ks.push(k); return '([^/]+)'; }) + '$'), ks, fn, o }); };
const parse = () => { const raw = (location.hash || '#/').slice(1) || '/'; const [p, q] = raw.split('?'); const Q = {}; new URLSearchParams(q || '').forEach((v, k) => (Q[k] = v)); return { p: p || '/', q: Q }; };
let VIEW = { title: '', back: false };
function unread() { if (!A.user) return 0; return DB.all('convos', c => c.members.includes(A.user.id)).reduce((s, c) => s + ((c.unread || {})[A.user.id] || 0), 0); }
function reqCount() { return A.co ? DB.all('requests', r => r.toCompanyId === A.co.id && r.status === 'pending').length : 0; }
function render() {
  A.user = DB.me(); A.co = A.user ? DB.companyOf(A.user.id) : null;
  const { p, q } = parse(); let r = null, params = {};
  for (const x of R) { const m = p.match(x.re); if (m) { r = x; x.ks.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1]))); break; } }
  if (!r) r = { fn: vNotFound, o: { pub: true } };
  if (!r.o.pub && !A.user) { location.hash = '#/welcome'; return; }
  if (r.o.guest && A.user) { location.hash = '#/'; return; }
  $$('.sheet-bg').forEach(x => x.remove());
  VIEW = { title: 'Industry Hub', back: !['/', '/market', '/messages', '/profile', '/welcome'].includes(p), tab: p };
  const un = unread(), rc = reqCount();
  const tab = (h, ico, k, n) => `<a href="${h}" class="${(h === '#/' ? p === '/' : p.startsWith(h.slice(1))) ? 'on' : ''}"><span class="ti">${ico}${n ? `<i>${n}</i>` : ''}</span><span>${t(k)}</span></a>`;
  $('#app').innerHTML = `<header class="bar">${VIEW.back ? `<button class="ib" data-act="back" aria-label="${t('c.back')}">‹</button>` : `<span class="logo">IH</span>`}
      <h1></h1><button class="ib lang" data-act="lang" aria-label="${t('c.lang')}">${A.lang.toUpperCase()}</button></header>
    <main id="v"></main>
    ${A.user ? `<nav class="tabs">${tab('#/', '🏠', 'nav.home')}${tab('#/market', '🔎', 'nav.market')}<a href="#/add" class="plus ${p === '/add' ? 'on' : ''}" aria-label="${t('nav.add')}"><span>＋</span></a>${tab('#/messages', '💬', 'nav.messages', un)}${tab('#/profile', '👤', 'nav.profile', rc)}</nav>` : ''}`;
  const main = $('#v');
  try { r.fn(main, params, q); } catch (e) { console.error(e); main.innerHTML = empty('⚠️', errMsg(e)); }
  $('.bar h1').textContent = VIEW.title;
  document.title = VIEW.title + ' · Industry Hub';
  window.scrollTo(0, 0);
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  const k = a.dataset.act;
  if (k === 'back') { history.length > 1 ? history.back() : go('#/'); }
  else if (k === 'lang') sheet(t('c.lang'), `<div class="list">${LANGS.map(l => `<button class="row-btn ${l === A.lang ? 'on' : ''}" data-l="${l}">${{ uz: "🇺🇿 O'zbekcha", en: '🇬🇧 English', ru: '🇷🇺 Русский' }[l]}</button>`).join('')}</div>`);
  else if (ACT[k]) { e.preventDefault(); ACT[k](a, e); }
});
document.addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b) { A.lang = b.dataset.l; try { localStorage.setItem('ihapp_lang', A.lang); } catch (x) { /* */ } document.documentElement.lang = A.lang; render(); } });
const ACT = {};
const empty = (ico, txt, cta = '') => `<div class="empty"><div>${ico}</div><p>${txt}</p>${cta}</div>`;
const needCo = () => `<div class="card note"><b>🏢 ${t('co.needT')}</b><p>${t('co.need')}</p><a class="btn pri" href="#/company">${t('co.create')}</a></div>`;
const hint = k => `<p class="hint">💡 ${t(k)}</p>`;

// ---------------- auth ----------------
function vWelcome(v) {
  VIEW.title = 'Industry Hub';
  const demos = [['aziz@demo.uz', 'Namangan Textile', t('ind.textile')], ['rustam@demo.uz', 'Tashkent Build Group', t('ind.construction')], ['sardor@demo.uz', 'EcoPlast Recycling', t('ind.plastic')], ['malika@demo.uz', 'Silk Road Logistics', t('ct2.logistics')]];
  v.innerHTML = `<section class="hero"><div class="hero-ico">🏭</div><h2>${t('w.title')}</h2><p>${t('w.sub')}</p>
    <div class="feat">${['products', 'materials', 'waste', 'jobs', 'logistics', 'ai'].map(k => `<span>${k === 'ai' ? '🤖' : MODS[k].icon} ${t('mod.' + k)}</span>`).join('')}</div>
    <a class="btn pri big" href="#/register">${t('auth.register')}</a><a class="btn ghost big" href="#/login">${t('auth.login')}</a></section>
    <div class="card"><b>🎯 ${t('w.demo')}</b><p class="mut">${t('w.demoD')}</p>${demos.map(([e, n, s]) => `<button class="row-btn demo" data-demo="${e}"><span><b>${n}</b><small>${s} · ${e} / demo123</small></span><span>›</span></button>`).join('')}</div>`;
  $$('[data-demo]', v).forEach(b => (b.onclick = () => busy(b, async () => { const u = await DB.login(b.dataset.demo, 'demo123'); toast(t('auth.hi', { n: u.name })); go('#/'); })));
}
function authForm(v, reg) {
  VIEW.title = reg ? t('auth.register') : t('auth.login');
  v.innerHTML = `<form class="card form" id="af" novalidate>
    ${reg ? `<div class="fld" data-f="name"><label>${t('f.fullName')} <i class="req">*</i></label><input name="name" autocomplete="name" placeholder="Aziz Karimov"><small class="er"></small></div>` : ''}
    <div class="fld" data-f="email"><label>${t('f.email')} <i class="req">*</i></label><input name="email" type="email" autocomplete="email" placeholder="info@company.uz"><small class="er"></small></div>
    <div class="fld" data-f="password"><label>${t('f.password')} <i class="req">*</i></label><input name="password" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}">${reg ? `<small class="ex">${t('auth.passHelp')}</small>` : ''}<small class="er"></small></div>
    <button class="btn pri big" type="submit">${reg ? t('auth.create') : t('auth.login')}</button>
    <p class="center mut">${reg ? t('auth.have') : t('auth.no')} <a href="${reg ? '#/login' : '#/register'}">${reg ? t('auth.login') : t('auth.register')}</a></p></form>`;
  const f = $('#af');
  f.onsubmit = e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(f)); const er = {};
    if (reg && (!d.name || d.name.trim().length < 3)) er.name = t('v.min', { n: 3 });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email || '')) er.email = t('v.email');
    if (!d.password || (reg && (d.password.length < 6 || !/\d/.test(d.password)))) er.password = reg ? t('auth.passHelp') : t('v.req');
    $$('.fld', f).forEach(el => { const m = er[el.dataset.f]; el.classList.toggle('bad', !!m); $('.er', el).textContent = m || ''; });
    if (Object.keys(er).length) return;
    busy($('button', f), async () => {
      if (reg) { const u = await DB.register(d); DB.startSession(u.id); toast(t('auth.created')); go('#/company'); }
      else { const u = await DB.login(d.email, d.password); toast(t('auth.hi', { n: u.name })); go('#/'); }
    });
  };
}

// ---------------- AI matching ----------------
const STOP = new Set(['and', 'the', 'for', 'with', 'from', 'new', 'all', 'our']);
const tok = s => (s || '').toLowerCase().split(/[^a-z0-9а-яёʻ'ğşçöüıа-я]+/i).filter(w => w.length > 2 && !STOP.has(w)).map(w => w.replace(/(s|es)$/, ''));
const shared = (a, b) => { const A1 = new Set(tok(a)); return [...new Set(tok(b).filter(w => A1.has(w)))]; };
function scoreItem(co, x, text, wantText) {
  let sc = 0; const why = [];
  const w = shared(wantText, text); if (w.length) { sc += 35 + Math.min(20, w.length * 6); why.push(t('ai.wNeed', { w: w.slice(0, 3).join(', ') })); }
  if (x.industry && x.industry === co.industry) { sc += 25; why.push(t('ai.wInd')); }
  if (x.city && co.city && x.city.toLowerCase() === co.city.toLowerCase()) { sc += 15; why.push(t('ai.wCity')); } else if (x.country === co.country) { sc += 6; why.push(t('ai.wCountry')); }
  const c = DB.get('companies', x.companyId || x.id); if (c && c.verified) { sc += 8; why.push(t('ai.wVer')); }
  return { sc: Math.min(99, sc), why };
}
function recommend(co) {
  const others = x => x.companyId !== co.id;
  const R2 = {};
  const pick = (arr, fn, min = 30) => arr.map(x => Object.assign({ x }, fn(x))).filter(r => r.sc >= min).sort((a, b) => b.sc - a.sc).slice(0, 6);
  R2.suppliers = pick(DB.all('materials', others).map(x => ['materials', x]).concat(DB.all('products', others).map(x => ['products', x])), ([, x]) => scoreItem(co, x, x.name + ' ' + x.description, co.needs), 40);
  R2.waste = pick(DB.all('waste', others).map(x => ['waste', x]), ([, x]) => { const r = scoreItem(co, x, x.name + ' ' + x.description + ' ' + x.industry, co.needs + (co.type === 'recycler' ? ' waste scrap film plastic metal' : '')); if (co.type === 'recycler') { r.sc = Math.min(99, r.sc + 15); r.why.push(t('ai.wRecycler')); } return r; }, 35);
  R2.buyers = pick(DB.all('companies', c => c.id !== co.id), c => { const w = shared(co.produces, c.needs); const r = { sc: 0, why: [] }; if (w.length) { r.sc = 45 + Math.min(30, w.length * 8); r.why.push(t('ai.wBuys', { w: w.slice(0, 3).join(', ') })); } if (c.city === co.city) { r.sc += 10; r.why.push(t('ai.wCity')); } if (c.verified) { r.sc += 8; r.why.push(t('ai.wVer')); } return r; }, 40);
  const comp = { manufacturer: ['supplier', 'logistics', 'recycler', 'buyer'], supplier: ['manufacturer', 'buyer', 'logistics'], buyer: ['manufacturer', 'supplier'], logistics: ['manufacturer', 'supplier', 'buyer'], recycler: ['manufacturer', 'buyer'], service: ['manufacturer'] };
  R2.partners = pick(DB.all('companies', c => c.id !== co.id), c => { const r = { sc: 0, why: [] }; if ((comp[co.type] || []).includes(c.type)) { r.sc += 35; r.why.push(t('ai.wComp', { a: t('ct2.' + c.type) })); } if (c.industry === co.industry) { r.sc += 25; r.why.push(t('ai.wInd')); } const w = shared(co.needs + ' ' + co.produces, c.produces + ' ' + c.needs); if (w.length) { r.sc += 20; r.why.push(t('ai.wCommon', { w: w.slice(0, 2).join(', ') })); } if (c.city === co.city) { r.sc += 8; r.why.push(t('ai.wCity')); } return r; }, 30);
  const myJobs = DB.all('jobs', j => j.companyId === co.id);
  R2.talent = pick(DB.all('specialists', others).map(x => ['specialists', x]), ([, x]) => scoreItem(co, x, x.profession + ' ' + x.skills + ' ' + x.industry, myJobs.map(j => j.name + ' ' + j.description).join(' ') + ' ' + co.industry), 30);
  R2.transport = co.type === 'logistics' ? pick(DB.all('logistics', x => others(x) && x.kind === 'request').map(x => ['logistics', x]), ([, x]) => scoreItem(co, x, x.from + ' ' + x.to, co.city + ' ' + co.about), 10)
    : pick(DB.all('logistics', x => others(x) && x.kind === 'offer').map(x => ['logistics', x]), ([, x]) => scoreItem(co, x, x.from + ' ' + x.to + ' ' + x.description, co.city + ' ' + co.country + ' ' + co.produces), 10);
  return R2;
}
const SECS = ['suppliers', 'buyers', 'partners', 'waste', 'talent', 'transport'];
function recRow(sec, r) {
  const meter = `<span class="sc" style="--p:${r.sc}%">${r.sc}%</span>`;
  const why = `<small class="why">✓ ${r.why.map(esc).join(' · ')}</small>`;
  if (sec === 'buyers' || sec === 'partners') { const c = r.x; return `<a class="card rec" href="#/c/${c.id}"><img class="lg" src="${esc(c.logo)}" alt=""><div class="it-b"><b>${esc(c.name)} ${badge(c)}</b><small>${t('ct2.' + c.type)} · ${t('ind.' + c.industry)} · ${esc(c.city)}</small>${why}</div>${meter}</a>`; }
  const [m, x] = r.x; return `<a class="card rec" href="#/m/${m}/${x.id}"><span class="mi" style="background:${MODS[m].color}">${MODS[m].icon}</span><div class="it-b"><b>${esc(x.name)}</b><small>${coName(x.companyId)} · ${priceLine(m, x)}</small>${why}</div>${meter}</a>`;
}
function vAI(v) {
  VIEW.title = t('mod.ai');
  if (!A.co) { v.innerHTML = needCo(); return; }
  const rec = recommend(A.co);
  v.innerHTML = `<div class="card ai-head"><b>🤖 ${t('ai.title')}</b><p>${t('ai.how')}</p><small class="mut">${t('ai.profile')}: <b>${t('ind.' + A.co.industry)}</b> · ${t('f.needs')}: ${esc(A.co.needs || '—')} · <a href="#/company">${t('c.edit')}</a></small></div>
    ${SECS.map(s => `<h3 class="sec">${t('ai.s.' + s)}</h3>${rec[s].length ? rec[s].map(r => recRow(s, r)).join('') : `<p class="mut small">${t('ai.none')}</p>`}`).join('')}`;
}

// ---------------- dashboard ----------------
function vHome(v) {
  VIEW.title = t('nav.home');
  const co = A.co;
  const low = co ? DB.all('stock', s => s.companyId === co.id && s.qty <= s.minLevel) : [];
  const tiles = [['products', '#/m/products'], ['materials', '#/m/materials'], ['partners', '#/partners'], ['waste', '#/m/waste'], ['jobs', '#/jobs'], ['logistics', '#/m/logistics'], ['warehouse', '#/warehouse'], ['messages', '#/messages'], ['company', '#/company'], ['ai', '#/ai']];
  const ico = { partners: '🤝', warehouse: '🏬', messages: '💬', company: '🏢', ai: '🤖', jobs: '💼' };
  const cnt = { products: DB.all('products').length, materials: DB.all('materials').length, waste: DB.all('waste').length, jobs: DB.all('jobs').length + DB.all('specialists').length, logistics: DB.all('logistics').length, partners: DB.all('companies').length, warehouse: co ? DB.all('stock', s => s.companyId === co.id).length : 0, messages: unread() };
  let top = [];
  if (co) { const r = recommend(co); top = SECS.flatMap(s => r[s].slice(0, 1).map(x => [s, x])).sort((a, b) => b[1].sc - a[1].sc).slice(0, 3); }
  v.innerHTML = `<div class="hello"><div><small>${t('h.hi')}</small><h2>${esc(A.user.name.split(' ')[0])} 👋</h2></div>${co ? `<a href="#/company"><img class="lg" src="${esc(co.logo || '')}" alt=""></a>` : ''}</div>
    ${co ? '' : needCo()}
    ${low.length ? `<a class="card warn" href="#/warehouse">⚠️ ${t('wh.lowAlert', { n: low.length })}</a>` : ''}
    <div class="grid">${tiles.map(([k, h]) => `<a class="tile" href="${h}"><span class="ti-ico" style="${MODS[k] ? `background:${MODS[k].color}` : ''}">${MODS[k] ? MODS[k].icon : ico[k]}</span><b>${t('mod.' + k)}</b>${cnt[k] ? `<small>${cnt[k]}</small>` : ''}</a>`).join('')}</div>
    ${top.length ? `<div class="row-h"><h3 class="sec">🤖 ${t('h.forYou')}</h3><a href="#/ai">${t('c.all')} ›</a></div>${top.map(([s, r]) => recRow(s, r)).join('')}` : ''}`;
}

// ---------------- generic listing module ----------------
function vList(v, p, q) {
  const m = p.mod; if (!MODS[m]) return vNotFound(v);
  VIEW.title = t('mod.' + m);
  const f = { q: q.q || '', ind: q.ind || '', sort: q.sort || 'new', mine: q.mine === '1', kind: q.kind || '' };
  let L = DB.all(m);
  if (f.mine) L = L.filter(x => A.co && x.companyId === A.co.id);
  if (f.q) { const s = f.q.toLowerCase(); L = L.filter(x => (x.name + ' ' + x.description + ' ' + (x.skills || '') + ' ' + (x.profession || '') + ' ' + (x.from || '') + ' ' + (x.to || '') + ' ' + coName(x.companyId)).toLowerCase().includes(s)); }
  if (f.ind) L = L.filter(x => x.industry === f.ind);
  if (f.kind) L = L.filter(x => x.kind === f.kind);
  const pk = m === 'jobs' || m === 'specialists' ? 'salary' : 'price';
  L.sort(f.sort === 'low' ? (a, b) => a[pk] - b[pk] : f.sort === 'high' ? (a, b) => b[pk] - a[pk] : (a, b) => b.createdAt.localeCompare(a.createdAt));
  let cmp = '';
  if (MODS[m].compare && L.length > 1 && (f.q || f.ind)) {
    const units = [...new Set(L.map(x => x.unit + x.currency))];
    if (units.length === 1) { const ps = L.map(x => x.price), mn = Math.min(...ps), mx = Math.max(...ps), av = ps.reduce((a, b) => a + b, 0) / ps.length; cmp = `<div class="card cmp"><b>📊 ${t('mat.compare')}</b><div class="cmp-r"><span>${t('mat.min')}<b>${money(mn, L[0].currency)}</b></span><span>${t('mat.avg')}<b>${money(av, L[0].currency)}</b></span><span>${t('mat.max')}<b>${money(mx, L[0].currency)}</b></span></div><small class="mut">/ ${t('u.' + L[0].unit)} · ${t('mat.saving', { p: Math.round((1 - mn / mx) * 100) })}</small></div>`; }
  }
  const minP = MODS[m].compare && cmp ? Math.min(...L.map(x => x.price)) : null;
  v.innerHTML = `${hint('hint.' + m)}
    <form class="search" id="sf"><input name="q" value="${esc(f.q)}" placeholder="🔎 ${t('c.search')}" aria-label="${t('c.search')}">
      <select name="ind" aria-label="${t('f.industry')}"><option value="">${t('c.allInd')}</option>${CAT.industries.map(x => `<option value="${x}" ${f.ind === x ? 'selected' : ''}>${t('ind.' + x)}</option>`).join('')}</select>
      ${m === 'logistics' ? `<select name="kind" aria-label="${t('f.kind')}"><option value="">${t('c.all')}</option><option value="offer" ${f.kind === 'offer' ? 'selected' : ''}>${t('lk.offer')}</option><option value="request" ${f.kind === 'request' ? 'selected' : ''}>${t('lk.request')}</option></select>` : ''}
      <select name="sort" aria-label="${t('c.sort')}"><option value="new">${t('s.new')}</option><option value="low" ${f.sort === 'low' ? 'selected' : ''}>${t('s.low')}</option><option value="high" ${f.sort === 'high' ? 'selected' : ''}>${t('s.high')}</option></select>
      <label class="tg"><input type="checkbox" name="mine" value="1" ${f.mine ? 'checked' : ''}> ${t('c.mine')}</label></form>
    ${cmp}<div class="row-h"><small class="mut">${t('c.found', { n: L.length })}</small><a class="btn pri sm" href="#/m/${m}/new">＋ ${t('c.add')}</a></div>
    ${L.length ? L.map(x => card(m, x, minP != null && x.price === minP ? `<span class="chip best">${t('mat.best')}</span>` : '')).join('') : empty(MODS[m].icon, t('c.none'), `<a class="btn pri" href="#/m/${m}/new">＋ ${t('c.add')}</a>`)}`;
  const sf = $('#sf');
  const sub = () => { const d = new URLSearchParams(); new FormData(sf).forEach((val, k) => { if (val) d.set(k, val); }); go(`#/m/${m}` + (d.toString() ? '?' + d : '')); };
  sf.onsubmit = e => { e.preventDefault(); sub(); };
  $$('select,input[type=checkbox]', sf).forEach(el => (el.onchange = sub));
}
function vForm(v, p, q) {
  const m = p.mod; if (!MODS[m]) return vNotFound(v);
  const ed = p.id ? DB.get(m, p.id) : null;
  VIEW.title = (ed ? t('c.edit') : t('c.add')) + ': ' + t('mod.' + m);
  if (!A.co) { v.innerHTML = needCo(); return; }
  if (ed && ed.companyId !== A.co.id) { v.innerHTML = empty('🔒', t('e.forbidden')); return; }
  const names = MODS[m].fields;
  const data = ed ? Object.assign({}, ed) : { currency: 'USD', country: A.co.country, city: A.co.city, industry: A.co.industry, images: [], kind: q.kind || '' };
  if (m === 'specialists' && !ed) data.name = A.user.name;
  const draw = () => {
    if ($('#mf')) readForm($('#mf'), names, data);
    v.innerHTML = `${hint('hint.form.' + m)}<form class="card form" id="mf" novalidate>${names.map(n => fieldHtml(n, data[n], m)).join('')}
      <button class="btn pri big" type="submit">${ed ? t('c.save') : t('c.publish')}</button></form>`;
    const f = $('#mf'); bindImgs(f, data, draw);
    f.onsubmit = e => { e.preventDefault(); readForm(f, names, data); if (!validate(f, names, data)) return;
      busy($('button[type=submit]', f), async () => {
        const rec = {}; names.forEach(n => (rec[n] = data[n] == null ? '' : data[n]));
        const r = ed ? DB.update(m, ed.id, rec) : DB.insert(m, Object.assign(rec, { companyId: A.co.id, ownerId: A.user.id }));
        toast(ed ? t('c.saved') : t('c.published')); go(`#/m/${m}/${r.id}`);
      }); };
  };
  draw();
}
function vDetail(v, p) {
  const m = p.mod, x = MODS[m] && DB.get(m, p.id); if (!x) return vNotFound(v);
  VIEW.title = t('mod.' + m);
  const c = DB.get('companies', x.companyId), own = A.co && A.co.id === x.companyId;
  const rows = MODS[m].fields.filter(n => !['name', 'description', 'images', 'currency', 'price', 'salary'].includes(n)).map(n => {
    let val = x[n]; if (val === '' || val == null) return '';
    const f = F[n] || {}; if (f.type === 'sel') { const o = f.opts().find(o2 => o2[0] === val); val = o ? o[1] : val; }
    if (n === 'qty' || n === 'moq') val = num(val) + ' ' + t('u.' + x.unit);
    if (n === 'experience') val = t('c.years', { n: val }); if (n === 'capacity') val = val + ' t';
    return `<dt>${has(`f.${n}.${m}`) ? t(`f.${n}.${m}`) : t('f.' + n)}</dt><dd>${esc(val)}</dd>`;
  }).join('');
  const actKey = MODS[m].act + (m === 'logistics' ? '.' + x.kind : '');
  v.innerHTML = `${x.images && x.images.length ? `<div class="gal">${x.images.map(s => `<img src="${esc(s)}" alt="">`).join('')}</div>` : `<div class="ph big" style="background:${MODS[m].color}">${MODS[m].icon}</div>`}
    <div class="card"><h2>${esc(x.name)}</h2><p class="pr big">${priceLine(m, x)}</p><p>${esc(x.description)}</p><dl class="dl">${rows}</dl><small class="mut">${t('c.posted')} ${ago(x.createdAt)}</small></div>
    ${c ? `<a class="card rec" href="#/c/${c.id}"><img class="lg" src="${esc(c.logo)}" alt=""><div class="it-b"><b>${esc(c.name)} ${badge(c)}</b><small>${t('ct2.' + c.type)} · 📍 ${esc(c.city)}</small></div><span>›</span></a>` : ''}
    ${own ? `<div class="acts"><a class="btn ghost" href="#/m/${m}/${x.id}/edit">✏️ ${t('c.edit')}</a><button class="btn ghost danger-t" data-act="del" data-m="${m}" data-id="${x.id}">🗑 ${t('c.delete')}</button></div>`
    : `<div class="acts sticky"><button class="btn pri big" data-act="contact" data-m="${m}" data-id="${x.id}">${t('act.' + actKey)}</button></div>`}`;
}
ACT.del = b => confirmS(t('c.delConfirm'), async () => { const x = DB.get(b.dataset.m, b.dataset.id); if (!x || !A.co || x.companyId !== A.co.id) throw new Error('forbidden'); DB.remove(b.dataset.m, x.id); toast(t('c.deleted')); go('#/m/' + b.dataset.m); });
ACT.contact = b => {
  const m = b.dataset.m, x = DB.get(m, b.dataset.id); if (!x) return;
  const actKey = MODS[m].act + (m === 'logistics' ? '.' + x.kind : '');
  const tpl = t('tpl.' + actKey, { name: x.name });
  sheet(t('act.' + actKey), `<p class="mut">${t('contact.d', { c: esc(coName(x.companyId)) })}</p><div class="fld" data-f="msg"><textarea id="cm" rows="4">${esc(tpl)}</textarea><small class="er"></small></div>`, t('msg.send'), w => {
    const txt = $('#cm', w).value.trim(); if (txt.length < 5) { $('.er', w).textContent = t('v.min', { n: 5 }); return false; }
    const cv = openConvo(x.ownerId); sendMsg(cv, txt, { m, id: x.id }); toast(t('msg.sent')); go('#/messages/' + cv.id);
  });
};

// jobs & specialists hub
function vJobs(v) {
  VIEW.title = t('mod.jobs');
  const j = DB.all('jobs').slice(-3).reverse(), s = DB.all('specialists').slice(-3).reverse();
  v.innerHTML = `${hint('hint.jobsHub')}<div class="seg"><a href="#/m/jobs" class="card tile2"><span>💼</span><b>${t('mod.vacancies')}</b><small>${DB.all('jobs').length}</small></a><a href="#/m/specialists" class="card tile2"><span>👷</span><b>${t('mod.specialists')}</b><small>${DB.all('specialists').length}</small></a></div>
    <div class="acts"><a class="btn pri" href="#/m/jobs/new">＋ ${t('jobs.post')}</a><a class="btn ghost" href="#/m/specialists/new">＋ ${t('jobs.profile')}</a></div>
    <div class="row-h"><h3 class="sec">${t('jobs.latestJ')}</h3><a href="#/m/jobs">${t('c.all')} ›</a></div>${j.map(x => card('jobs', x)).join('')}
    <div class="row-h"><h3 class="sec">${t('jobs.latestS')}</h3><a href="#/m/specialists">${t('c.all')} ›</a></div>${s.map(x => card('specialists', x)).join('')}`;
}

// ---------------- market (global search) ----------------
function vMarket(v, p, q) {
  VIEW.title = t('nav.market');
  const s = (q.q || '').toLowerCase();
  const res = s ? MODKEYS.flatMap(m => DB.all(m).filter(x => (x.name + ' ' + x.description + ' ' + (x.skills || '') + ' ' + t('ind.' + x.industry)).toLowerCase().includes(s)).map(x => [m, x])) : [];
  v.innerHTML = `<form class="search" id="gs"><input name="q" value="${esc(q.q || '')}" placeholder="🔎 ${t('mk.ph')}" aria-label="${t('c.search')}"><button class="btn pri">${t('c.search')}</button></form>
    ${s ? `<small class="mut">${t('c.found', { n: res.length })}</small>${res.map(([m, x]) => card(m, x, `<span class="chip">${MODS[m].icon} ${t('mod.' + m)}</span>`)).join('') || empty('🔍', t('c.none'))}`
    : `<p class="mut">${t('mk.d')}</p><div class="ex-chips">${['cotton', 'rebar', 'PET', 'welder', 'Moscow'].map(w => `<a class="chip" href="#/market?q=${w}">${w}</a>`).join('')}</div>
      <div class="grid g2">${MODKEYS.map(m => `<a class="tile" href="#/m/${m}"><span class="ti-ico" style="background:${MODS[m].color}">${MODS[m].icon}</span><b>${t('mod.' + m)}</b><small>${DB.all(m).length}</small></a>`).join('')}<a class="tile" href="#/partners"><span class="ti-ico">🤝</span><b>${t('mod.partners')}</b><small>${DB.all('companies').length}</small></a></div>`}`;
  $('#gs').onsubmit = e => { e.preventDefault(); const val = e.target.q.value.trim(); go('#/market' + (val ? '?q=' + encodeURIComponent(val) : '')); };
}
function vAdd(v) {
  VIEW.title = t('nav.add');
  v.innerHTML = `<p class="mut">${t('add.d')}</p><div class="list">${MODKEYS.map(m => `<a class="card rec" href="#/m/${m}/new"><span class="mi" style="background:${MODS[m].color}">${MODS[m].icon}</span><div class="it-b"><b>${t('add.' + m)}</b><small>${t('hint.' + m)}</small></div><span>›</span></a>`).join('')}
    <a class="card rec" href="#/warehouse/new"><span class="mi">🏬</span><div class="it-b"><b>${t('add.stock')}</b><small>${t('hint.warehouse')}</small></div><span>›</span></a></div>`;
}

// ---------------- partners ----------------
function vPartners(v, p, q) {
  VIEW.title = t('mod.partners');
  let L = DB.all('companies', c => !A.co || c.id !== A.co.id);
  if (q.q) { const s = q.q.toLowerCase(); L = L.filter(c => (c.name + ' ' + c.produces + ' ' + c.needs + ' ' + c.about + ' ' + c.city).toLowerCase().includes(s)); }
  if (q.ind) L = L.filter(c => c.industry === q.ind);
  if (q.type) L = L.filter(c => c.type === q.type);
  v.innerHTML = `${hint('hint.partners')}<form class="search" id="pf"><input name="q" value="${esc(q.q || '')}" placeholder="🔎 ${t('p.ph')}">
    <select name="ind"><option value="">${t('c.allInd')}</option>${CAT.industries.map(x => `<option value="${x}" ${q.ind === x ? 'selected' : ''}>${t('ind.' + x)}</option>`).join('')}</select>
    <select name="type"><option value="">${t('c.allTypes')}</option>${CAT.ctypes.map(x => `<option value="${x}" ${q.type === x ? 'selected' : ''}>${t('ct2.' + x)}</option>`).join('')}</select></form>
    <div class="row-h"><small class="mut">${t('c.found', { n: L.length })}</small><a href="#/requests">📨 ${t('p.requests')}${reqCount() ? ` (${reqCount()})` : ''}</a></div>
    ${L.map(c => `<a class="card rec" href="#/c/${c.id}"><img class="lg" src="${esc(c.logo)}" alt=""><div class="it-b"><b>${esc(c.name)} ${badge(c)}</b><small>${t('ct2.' + c.type)} · ${t('ind.' + c.industry)} · 📍 ${esc(c.city)}</small><small class="mut">${esc(c.produces)}</small></div><span>›</span></a>`).join('') || empty('🤷', t('c.none'))}`;
  const f = $('#pf'); const sub = () => { const d = new URLSearchParams(); new FormData(f).forEach((val, k) => { if (val) d.set(k, val); }); go('#/partners' + (d.toString() ? '?' + d : '')); };
  f.onsubmit = e => { e.preventDefault(); sub(); }; $$('select', f).forEach(s => (s.onchange = sub));
}
function partnered(c) { return A.co && !!DB.find('requests', r => r.status === 'accepted' && ((r.fromCompanyId === A.co.id && r.toCompanyId === c.id) || (r.toCompanyId === A.co.id && r.fromCompanyId === c.id))); }
function vCompany(v, p) {
  const c = DB.get('companies', p.id); if (!c) return vNotFound(v);
  VIEW.title = c.name; const own = A.co && A.co.id === c.id, open = own || partnered(c);
  const items = MODKEYS.flatMap(m => DB.all(m, x => x.companyId === c.id).map(x => [m, x]));
  v.innerHTML = `<div class="card co-h"><img class="lg xl" src="${esc(c.logo)}" alt=""><div><h2>${esc(c.name)} ${badge(c)}</h2><small>${t('ct2.' + c.type)} · ${t('ind.' + c.industry)} · 📍 ${esc(c.city)}, ${t('ct.' + c.country)}</small></div></div>
    <div class="card"><p>${esc(c.about)}</p><dl class="dl"><dt>${t('f.produces')}</dt><dd>${esc(c.produces) || '—'}</dd><dt>${t('f.needs')}</dt><dd>${esc(c.needs) || '—'}</dd><dt>${t('f.stir')}</dt><dd>${own ? esc(c.stir) : esc(String(c.stir).slice(0, 2)) + '*****' + esc(String(c.stir).slice(-2))} ${c.verified ? `<span class="chip best">${t('co.verified')}</span>` : ''}</dd>
      ${open ? `<dt>${t('f.phone')}</dt><dd>${esc(c.phone)}</dd><dt>${t('f.email')}</dt><dd>${esc(c.email)}</dd>` : `<dt>${t('f.phone')}</dt><dd class="mut">🔒 ${t('co.locked')}</dd>`}</dl></div>
    ${own ? `<div class="acts"><a class="btn pri" href="#/company">✏️ ${t('c.edit')}</a></div>` : `<div class="acts"><button class="btn pri" data-act="partner" data-id="${c.id}">🤝 ${t('p.send')}</button><button class="btn ghost" data-act="chat" data-u="${c.ownerId}">💬 ${t('msg.write')}</button></div>`}
    <h3 class="sec">${t('co.listings')} (${items.length})</h3>${items.map(([m, x]) => card(m, x, `<span class="chip">${MODS[m].icon} ${t('mod.' + m)}</span>`)).join('') || `<p class="mut">${t('c.none')}</p>`}`;
}
ACT.partner = b => {
  if (!A.co) { toast(t('co.need'), 'err'); go('#/company'); return; }
  const to = DB.get('companies', b.dataset.id);
  const ex = DB.find('requests', r => ((r.fromCompanyId === A.co.id && r.toCompanyId === to.id) || (r.toCompanyId === A.co.id && r.fromCompanyId === to.id)) && r.status !== 'rejected');
  if (ex) { toast(t(ex.status === 'accepted' ? 'p.already' : 'p.pending'), 'info'); go('#/requests'); return; }
  sheet(t('p.send'), `<p class="mut">${t('p.d', { c: esc(to.name) })}</p><div class="fld" data-f="m"><textarea id="pm" rows="4" placeholder="${esc(t('p.ex'))}">${esc(t('p.ex'))}</textarea><small class="er"></small></div>`, t('msg.send'), w => {
    const m = $('#pm', w).value.trim(); if (m.length < 10) { $('.er', w).textContent = t('v.min', { n: 10 }); return false; }
    DB.insert('requests', { fromCompanyId: A.co.id, toCompanyId: to.id, fromUserId: A.user.id, toUserId: to.ownerId, message: m, status: 'pending' }); toast(t('p.sent')); render();
  });
};
function vRequests(v, p, q) {
  VIEW.title = t('p.requests'); if (!A.co) { v.innerHTML = needCo(); return; }
  const tab = q.tab === 'out' ? 'out' : 'in';
  const L = DB.all('requests', r => (tab === 'in' ? r.toCompanyId : r.fromCompanyId) === A.co.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  v.innerHTML = `<div class="seg2"><a href="#/requests" class="${tab === 'in' ? 'on' : ''}">${t('p.in')}</a><a href="#/requests?tab=out" class="${tab === 'out' ? 'on' : ''}">${t('p.out')}</a></div>
    ${L.map(r => { const c = DB.get('companies', tab === 'in' ? r.fromCompanyId : r.toCompanyId); if (!c) return ''; return `<div class="card"><a class="rec-in" href="#/c/${c.id}"><img class="lg" src="${esc(c.logo)}" alt=""><div><b>${esc(c.name)}</b><small class="mut">${ago(r.createdAt)}</small></div><span class="chip st-${r.status}">${t('rs.' + r.status)}</span></a><p class="quote">“${esc(r.message)}”</p>
      ${tab === 'in' && r.status === 'pending' ? `<div class="acts"><button class="btn pri" data-act="req" data-id="${r.id}" data-s="accepted">✔ ${t('p.accept')}</button><button class="btn ghost" data-act="req" data-id="${r.id}" data-s="rejected">✕ ${t('p.reject')}</button></div>` : ''}
      ${r.status === 'accepted' ? `<button class="btn ghost sm" data-act="chat" data-u="${c.ownerId}">💬 ${t('msg.write')}</button>` : ''}</div>`; }).join('') || empty('📭', t('c.none'), `<a class="btn pri" href="#/partners">${t('mod.partners')}</a>`)}`;
}
ACT.req = b => busy(b, async () => { const r = DB.get('requests', b.dataset.id); if (!r || r.toCompanyId !== A.co.id || r.status !== 'pending') throw new Error('forbidden'); DB.update('requests', r.id, { status: b.dataset.s }); toast(t('rs.' + b.dataset.s)); render(); });

// ---------------- messages ----------------
function openConvo(other) { let cv = DB.find('convos', c => c.members.includes(A.user.id) && c.members.includes(other)); if (!cv) cv = DB.insert('convos', { members: [A.user.id, other], lastAt: DB.now(), unread: {} }); return cv; }
function sendMsg(cv, text, ref) { cv = DB.get('convos', cv.id); const o = cv.members.find(x => x !== A.user.id); DB.insert('messages', { convoId: cv.id, senderId: A.user.id, text, ref: ref || null }); DB.update('convos', cv.id, { lastAt: DB.now(), unread: Object.assign({}, cv.unread, { [o]: ((cv.unread || {})[o] || 0) + 1 }) }); }
ACT.chat = b => { const o = b.dataset.u; if (o === A.user.id) { toast(t('msg.self'), 'err'); return; } go('#/messages/' + openConvo(o).id); };
const other = cv => { const o = cv.members.find(x => x !== A.user.id); const c = DB.companyOf(o); const u = DB.get('users', o); return { c, name: c ? c.name : u ? u.name : '?', logo: c ? c.logo : '' }; };
function vMessages(v) {
  VIEW.title = t('nav.messages');
  const L = DB.all('convos', c => c.members.includes(A.user.id)).sort((a, b) => b.lastAt.localeCompare(a.lastAt));
  v.innerHTML = L.map(c => { const o = other(c), last = DB.all('messages', m => m.convoId === c.id).pop(), un = (c.unread || {})[A.user.id] || 0;
    return `<a class="card rec" href="#/messages/${c.id}">${o.logo ? `<img class="lg" src="${esc(o.logo)}" alt="">` : '<span class="mi">👤</span>'}<div class="it-b"><b>${esc(o.name)}</b><small class="mut clip">${last ? esc(last.text) : ''}</small></div><span class="side-r"><small class="mut">${ago(c.lastAt)}</small>${un ? `<i class="dot">${un}</i>` : ''}</span></a>`; }).join('') || empty('💬', t('msg.none'), `<a class="btn pri" href="#/partners">${t('mod.partners')}</a>`);
}
let thread = null;
function vThread(v, p) {
  const cv = DB.get('convos', p.id); if (!cv || !cv.members.includes(A.user.id)) { v.innerHTML = empty('🔒', t('e.forbidden')); return; }
  const o = other(cv); VIEW.title = o.name;
  v.classList.add('chat');
  v.innerHTML = `<div id="msgs" class="msgs" aria-live="polite"></div><form class="composer" id="cf"><textarea id="mt" rows="1" placeholder="${t('msg.ph')}" aria-label="${t('msg.ph')}"></textarea><button class="btn pri" aria-label="${t('msg.send')}">➤</button></form>`;
  thread = () => {
    const c = DB.get('convos', cv.id); if ((c.unread || {})[A.user.id]) DB.update('convos', c.id, { unread: Object.assign({}, c.unread, { [A.user.id]: 0 }) });
    const box = $('#msgs'); if (!box) return;
    box.innerHTML = DB.all('messages', m => m.convoId === cv.id).map(m => { const r = m.ref && DB.get(m.ref.m, m.ref.id);
      return `<div class="msg ${m.senderId === A.user.id ? 'me' : ''}">${r ? `<a class="ref" href="#/m/${m.ref.m}/${r.id}">${MODS[m.ref.m].icon} ${esc(r.name)}</a>` : ''}<p>${esc(m.text)}</p><time>${ago(m.createdAt)}</time></div>`; }).join('') || `<p class="mut center">${t('msg.first')}</p>`;
    box.scrollTop = box.scrollHeight; window.scrollTo(0, document.body.scrollHeight);
  };
  thread();
  const f = $('#cf'), ta = $('#mt');
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); f.requestSubmit(); } });
  f.onsubmit = e => { e.preventDefault(); const txt = ta.value.trim(); if (!txt) return; sendMsg(cv, txt); ta.value = ''; thread(); };
}

// ---------------- warehouse ----------------
function vWarehouse(v) {
  VIEW.title = t('mod.warehouse'); if (!A.co) { v.innerHTML = needCo(); return; }
  const L = DB.all('stock', s => s.companyId === A.co.id).sort((a, b) => (a.qty / (a.minLevel || 1)) - (b.qty / (b.minLevel || 1)));
  const mv = DB.all('moves', m => m.companyId === A.co.id), today = new Date().toISOString().slice(0, 10);
  const low = L.filter(s => s.qty <= s.minLevel).length;
  v.innerHTML = `${hint('hint.warehouse')}<div class="stats"><div><b>${L.length}</b><small>${t('wh.items')}</small></div><div class="${low ? 'red' : ''}"><b>${low}</b><small>${t('wh.low')}</small></div><div><b>${mv.filter(m => m.createdAt.startsWith(today)).length}</b><small>${t('wh.today')}</small></div></div>
    <div class="row-h"><h3 class="sec">${t('wh.list')}</h3><a class="btn pri sm" href="#/warehouse/new">＋ ${t('c.add')}</a></div>
    ${L.map(s => { const pc = Math.min(100, Math.round((s.qty / Math.max(1, s.minLevel * 2)) * 100)); return `<a class="card stock" href="#/warehouse/${s.id}"><div class="row-h"><b>${esc(s.name)}</b>${s.qty <= s.minLevel ? `<span class="chip st-rejected">${t('wh.lowB')}</span>` : ''}</div><small class="mut">${esc(s.sku)} · ${t('wk.' + s.kind)}</small><div class="bar ${s.qty <= s.minLevel ? 'red' : ''}"><span style="width:${pc}%"></span></div><small><b>${num(s.qty)}</b> ${t('u.' + s.unit)} · ${t('wh.min')}: ${num(s.minLevel)}</small></a>`; }).join('') || empty('🏬', t('wh.none'), `<a class="btn pri" href="#/warehouse/new">＋ ${t('c.add')}</a>`)}
    ${mv.length ? `<h3 class="sec">${t('wh.recent')}</h3><div class="card">${mv.slice(-6).reverse().map(moveRow).join('')}</div>` : ''}`;
}
const moveRow = m => { const s = DB.get('stock', m.stockId); return `<div class="mv"><span class="mv-${m.dir}">${m.dir === 'in' ? '⬇ +' : '⬆ −'}${num(m.qty)}</span><span>${s ? esc(s.name) : ''}<small class="mut">${esc(m.note)}</small></span><small class="mut">${ago(m.createdAt)}</small></div>`; };
const WF = ['name', 'sku', 'skind', 'qty', 'unit', 'minLevel'];
Object.assign(F, { sku: { req: 1 }, skind: { type: 'sel', req: 1, opts: () => [['raw', t('wk.raw')], ['product', t('wk.product')]] }, minLevel: { type: 'num', req: 1, min: 0 } });
function vStockForm(v, p) {
  if (!A.co) { v.innerHTML = needCo(); return; }
  const ed = p.id ? DB.get('stock', p.id) : null; if (ed && ed.companyId !== A.co.id) { v.innerHTML = empty('🔒', t('e.forbidden')); return; }
  VIEW.title = ed ? t('c.edit') : t('add.stock');
  const data = ed ? Object.assign({}, ed, { skind: ed.kind }) : { skind: 'raw', unit: 'kg', qty: 0, sku: 'SKU-' + Math.floor(Math.random() * 900 + 100) };
  const names = ed ? WF.filter(n => n !== 'qty') : WF;
  v.innerHTML = `${hint('hint.stockForm')}<form class="card form" id="wf" novalidate>${names.map(n => fieldHtml(n, data[n], 'stock')).join('')}<button class="btn pri big">${t('c.save')}</button></form>`;
  const f = $('#wf');
  f.onsubmit = e => { e.preventDefault(); readForm(f, names, data); if (!validate(f, names, data)) return;
    busy($('button', f), async () => { const rec = {}; names.forEach(n => (rec[n === 'skind' ? 'kind' : n] = data[n]));
      let r; if (ed) r = DB.update('stock', ed.id, rec); else { r = DB.insert('stock', Object.assign(rec, { companyId: A.co.id })); if (rec.qty > 0) DB.insert('moves', { stockId: r.id, companyId: A.co.id, dir: 'in', qty: rec.qty, note: t('wh.opening'), by: A.user.id }); }
      toast(t('c.saved')); go('#/warehouse/' + r.id); }); };
}
function vStock(v, p) {
  const s = DB.get('stock', p.id); if (!s || !A.co || s.companyId !== A.co.id) { v.innerHTML = empty('🔒', t('e.forbidden')); return; }
  VIEW.title = s.name;
  const mv = DB.all('moves', m => m.stockId === s.id).reverse();
  v.innerHTML = `<div class="card"><small class="mut">${esc(s.sku)} · ${t('wk.' + s.kind)}</small><p class="pr big"><b>${num(s.qty)}</b> ${t('u.' + s.unit)}</p>${s.qty <= s.minLevel ? `<p class="chip st-rejected">⚠️ ${t('wh.lowT', { n: num(s.minLevel) })}</p>` : `<small class="mut">${t('wh.min')}: ${num(s.minLevel)}</small>`}</div>
    <div class="acts"><button class="btn pri" data-act="move" data-id="${s.id}" data-d="in">⬇ ${t('wh.in')}</button><button class="btn ghost" data-act="move" data-id="${s.id}" data-d="out">⬆ ${t('wh.out')}</button></div>
    ${s.qty <= s.minLevel ? `<a class="card rec" href="#/m/materials?q=${encodeURIComponent(s.name.split(' ')[0])}"><span class="mi">🧱</span><div class="it-b"><b>${t('wh.reorder')}</b><small>${t('wh.reorderD')}</small></div><span>›</span></a>` : ''}
    <h3 class="sec">${t('wh.history')}</h3><div class="card">${mv.map(moveRow).join('') || `<p class="mut">${t('c.none')}</p>`}</div>
    <div class="acts"><a class="btn ghost" href="#/warehouse/${s.id}/edit">✏️ ${t('c.edit')}</a><button class="btn ghost danger-t" data-act="delStock" data-id="${s.id}">🗑 ${t('c.delete')}</button></div>`;
}
ACT.move = b => {
  const s = DB.get('stock', b.dataset.id), d = b.dataset.d;
  sheet(d === 'in' ? t('wh.in') : t('wh.out'), `<div class="fld" data-f="q"><label>${t('f.qty')} (${t('u.' + s.unit)}) <i class="req">*</i></label><input id="mq" type="number" inputmode="decimal" min="0" step="any"><small class="ex">${d === 'out' ? t('wh.avail', { n: num(s.qty) }) : t('c.example') + ': 500'}</small><small class="er"></small></div>
    <div class="fld"><label>${t('f.note')}</label><input id="mn" placeholder="${d === 'in' ? t('ex.noteIn') : t('ex.noteOut')}"></div>`, t('c.save'), w => {
    const q = Number($('#mq', w).value), cur = DB.get('stock', s.id);
    if (!q || q <= 0) { $('.er', w).textContent = t('v.num'); return false; }
    if (d === 'out' && q > cur.qty) { $('.er', w).textContent = t('wh.notEnough', { n: num(cur.qty) }); return false; }
    DB.update('stock', s.id, { qty: d === 'in' ? cur.qty + q : cur.qty - q });
    DB.insert('moves', { stockId: s.id, companyId: A.co.id, dir: d, qty: q, note: $('#mn', w).value.trim() || (d === 'in' ? t('wh.in') : t('wh.out')), by: A.user.id });
    toast(t('c.saved')); render();
  });
};
ACT.delStock = b => confirmS(t('c.delConfirm'), async () => { DB.remove('stock', b.dataset.id); DB.removeWhere('moves', m => m.stockId === b.dataset.id); toast(t('c.deleted')); go('#/warehouse'); });

// ---------------- profile & company ----------------
const CF = ['name', 'industry', 'ctype', 'stir', 'about', 'produces', 'needs', 'phone', 'email', 'country', 'city'];
Object.assign(F, { ctype: { type: 'sel', req: 1, opts: () => CAT.ctypes.map(x => [x, t('ct2.' + x)]) }, stir: { req: 1 }, about: { type: 'area', req: 1, min: 10 }, produces: { req: 1 }, needs: {}, phone: { req: 1 }, email: { req: 1 } });
function vCompanyEdit(v) {
  const ed = A.co; VIEW.title = ed ? t('co.edit') : t('co.create');
  const data = ed ? Object.assign({}, ed, { ctype: ed.type }) : { email: A.user.email, country: 'Uzbekistan' };
  let logo = ed ? ed.logo : '';
  const draw = () => {
    if ($('#cf')) readForm($('#cf'), CF, data);
    v.innerHTML = `${hint('hint.company')}<form class="card form" id="cf" novalidate><div class="logo-up">${logo ? `<img class="lg xl" src="${esc(logo)}" alt="">` : '<span class="lg xl ph2">🏢</span>'}<label class="btn ghost sm">📷 ${t('co.logo')}<input type="file" accept="image/*" hidden id="lgi"></label></div>
      ${CF.map(n => fieldHtml(n, data[n], 'company')).join('')}<button class="btn pri big">${ed ? t('c.save') : t('co.create')}</button></form>`;
    $('#lgi').onchange = async e => { try { logo = await readImg(e.target.files[0], 200); draw(); } catch (er) { toast(errMsg(er), 'err'); } };
    const f = $('#cf');
    f.onsubmit = e => { e.preventDefault(); readForm(f, CF, data);
      if (!validate(f, CF, data, d => { const er = {}; if (!/^\d{9}$/.test(d.stir || '')) er.stir = t('v.stir'); else if (DB.find('companies', c => c.stir === d.stir && (!ed || c.id !== ed.id))) er.stir = t('v.stirDup'); if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) er.email = t('v.email'); return er; })) return;
      busy($('button.big', f), async () => {
        const rec = { name: data.name, industry: data.industry, type: data.ctype, stir: data.stir, about: data.about, produces: data.produces, needs: data.needs, phone: data.phone, email: data.email, country: data.country, city: data.city, logo: logo || genLogo(data.name) };
        if (ed) { if (ed.stir !== rec.stir) rec.verified = false; DB.update('companies', ed.id, rec); } else DB.insert('companies', Object.assign(rec, { ownerId: A.user.id, verified: false }));
        toast(t('c.saved')); go(ed ? '#/profile' : '#/ai');
      }); };
  };
  draw();
}
function genLogo(n) { const i = (n || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase(); return 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" rx="22" fill="#1f3b57"/><text x="48" y="60" font-family="Arial" font-size="34" font-weight="700" fill="#fff" text-anchor="middle">${i}</text></svg>`); }
function vProfile(v) {
  VIEW.title = t('nav.profile'); const co = A.co;
  const mine = co ? MODKEYS.map(m => [m, DB.all(m, x => x.companyId === co.id).length]) : [];
  v.innerHTML = `<div class="card co-h"><span class="av">${esc(A.user.name[0])}</span><div><h2>${esc(A.user.name)}</h2><small class="mut">${esc(A.user.email)}</small></div></div>
    ${co ? `<a class="card rec" href="#/c/${co.id}"><img class="lg" src="${esc(co.logo)}" alt=""><div class="it-b"><b>${esc(co.name)} ${badge(co)}</b><small>${t('ct2.' + co.type)} · ${t('ind.' + co.industry)}</small><small class="mut">${co.verified ? t('co.verified') : t('co.pendingVer')}</small></div><span>›</span></a>
      <div class="list"><a class="row-btn" href="#/company">🏢 ${t('co.edit')}<span>›</span></a><a class="row-btn" href="#/requests">📨 ${t('p.requests')}${reqCount() ? ` <i class="dot">${reqCount()}</i>` : ''}<span>›</span></a><a class="row-btn" href="#/warehouse">🏬 ${t('mod.warehouse')}<span>›</span></a><a class="row-btn" href="#/ai">🤖 ${t('mod.ai')}<span>›</span></a></div>
      <h3 class="sec">${t('pr.mine')}</h3><div class="grid g3">${mine.map(([m, n]) => `<a class="tile" href="#/m/${m}?mine=1"><span class="ti-ico" style="background:${MODS[m].color}">${MODS[m].icon}</span><b>${t('mod.' + m)}</b><small>${n}</small></a>`).join('')}</div>` : needCo()}
    <h3 class="sec">${t('pr.settings')}</h3><div class="list"><button class="row-btn" data-act="lang">🌐 ${t('c.lang')}: ${{ uz: "O'zbekcha", en: 'English', ru: 'Русский' }[A.lang]}<span>›</span></button>
      <button class="row-btn" data-act="reset">♻️ ${t('pr.reset')}<span>›</span></button><button class="row-btn danger-t" data-act="logout">🚪 ${t('auth.logout')}<span>›</span></button></div>
    <p class="mut center small">Industry Hub · v1.0</p>`;
}
ACT.logout = () => { DB.logout(); toast(t('auth.out'), 'info'); go('#/welcome'); };
ACT.reset = () => confirmS(t('pr.resetC'), async () => { await DB.reset(); toast(t('c.saved')); go('#/welcome'); });
function vNotFound(v) { VIEW.title = '404'; v.innerHTML = empty('🧭', t('e.404'), `<a class="btn pri" href="#/">${t('nav.home')}</a>`); }

// ---------------- routes ----------------
route('/welcome', vWelcome, { pub: true, guest: true });
route('/login', v => authForm(v, false), { pub: true, guest: true });
route('/register', v => authForm(v, true), { pub: true, guest: true });
route('/', vHome); route('/market', vMarket); route('/add', vAdd); route('/ai', vAI); route('/jobs', vJobs);
route('/m/:mod', vList); route('/m/:mod/new', vForm); route('/m/:mod/:id', vDetail); route('/m/:mod/:id/edit', vForm);
route('/partners', vPartners); route('/c/:id', vCompany); route('/requests', vRequests);
route('/messages', vMessages); route('/messages/:id', vThread);
route('/warehouse', vWarehouse); route('/warehouse/new', vStockForm); route('/warehouse/:id', vStock); route('/warehouse/:id/edit', vStockForm);
route('/profile', vProfile); route('/company', vCompanyEdit);

window.addEventListener('hashchange', render);
window.addEventListener('storage', e => {
  if (e.key !== 'ihapp_db_v1') return; DB.reload();
  if (parse().p.startsWith('/messages/') && thread) { thread(); return; }
  const a = document.activeElement; if (!(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) && !$('.sheet-bg')) render();
});
(async () => {
  let l = null; try { l = localStorage.getItem('ihapp_lang'); } catch (e) { /* */ }
  A.lang = LANGS.includes(l) ? l : 'uz'; document.documentElement.lang = A.lang;
  await DB.init(); render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
