/* Industry Hub App — data layer: browser database (localStorage) with CRUD, auth, sessions and demo data.
   The API (all/get/insert/update/remove) mirrors a REST/SQL backend so it can be swapped for Supabase/PostgreSQL. */
const CAT = {
  industries: ['textile', 'metal', 'construction', 'food', 'chemical', 'plastic', 'wood', 'electronics', 'auto', 'agro', 'energy', 'other'],
  ctypes: ['manufacturer', 'supplier', 'buyer', 'logistics', 'recycler', 'service'],
  units: ['kg', 'ton', 'piece', 'meter', 'm3', 'liter', 'set'],
  currencies: ['USD', 'UZS'],
  jobTypes: ['full', 'part', 'contract', 'remote'],
  vehicles: ['truck20', 'truck10', 'van', 'reefer', 'container', 'rail'],
  conditions: ['clean', 'mixed', 'needsSorting'],
  countries: ['Uzbekistan', 'Kazakhstan', 'Kyrgyzstan', 'Tajikistan', 'Russia', 'Turkey', 'China', 'Other'],
};

const DB = (() => {
  const KEY = 'ihapp_db_v1', SKEY = 'ihapp_sess';
  const COLS = ['users', 'companies', 'products', 'materials', 'waste', 'jobs', 'specialists', 'logistics', 'stock', 'moves', 'requests', 'convos', 'messages'];
  let s = null;
  const ls = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del: k => { try { localStorage.removeItem(k); } catch (e) { /* */ } },
  };
  const ss = {
    get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* */ } },
    del: k => { try { sessionStorage.removeItem(k); } catch (e) { /* */ } },
  };
  const empty = () => { const o = { v: 1 }; COLS.forEach(c => (o[c] = [])); return o; };
  function load() { try { s = JSON.parse(ls.get(KEY)); } catch (e) { s = null; } if (!s || !s.v) s = empty(); COLS.forEach(c => { if (!Array.isArray(s[c])) s[c] = []; }); }
  function save() { if (!ls.set(KEY, JSON.stringify(s))) throw new Error('storage'); }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const now = () => new Date().toISOString();
  const cl = o => JSON.parse(JSON.stringify(o));
  const all = (c, f) => { const r = s[c].map(cl); return f ? r.filter(f) : r; };
  const get = (c, id) => { const r = s[c].find(x => x.id === id); return r ? cl(r) : null; };
  const find = (c, f) => { const r = s[c].find(f); return r ? cl(r) : null; };
  function insert(c, o) { const r = Object.assign({ id: uid(), createdAt: now(), updatedAt: now() }, o); s[c].push(r); save(); return cl(r); }
  function update(c, id, p) { const i = s[c].findIndex(x => x.id === id); if (i < 0) throw new Error('notfound'); s[c][i] = Object.assign({}, s[c][i], p, { updatedAt: now() }); save(); return cl(s[c][i]); }
  function remove(c, id) { s[c] = s[c].filter(x => x.id !== id); save(); }
  function removeWhere(c, f) { s[c] = s[c].filter(x => !f(x)); save(); }

  async function hash(p, salt) {
    const txt = salt + '::' + p;
    if (window.crypto && crypto.subtle) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)); return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join(''); }
    let h = 5381; for (let i = 0; i < txt.length; i++) h = ((h << 5) + h + txt.charCodeAt(i)) | 0; return 'x' + (h >>> 0).toString(16);
  }
  async function register({ name, email, password }) {
    email = email.trim().toLowerCase();
    if (find('users', u => u.email === email)) throw new Error('emailTaken');
    const salt = uid(); return insert('users', { name: name.trim(), email, salt, pass: await hash(password, salt) });
  }
  async function login(email, password) {
    email = email.trim().toLowerCase(); const u = s.users.find(x => x.email === email);
    if (!u || u.pass !== await hash(password, u.salt)) throw new Error('badLogin');
    startSession(u.id); return cl(u);
  }
  function startSession(id) { ss.set(SKEY, id); ls.set(SKEY, id); ss.del('ihapp_out'); }
  function logout() { ss.del(SKEY); ls.del(SKEY); ss.set('ihapp_out', '1'); }
  function me() { const id = ss.get(SKEY) || (ss.get('ihapp_out') ? null : ls.get(SKEY)); return id ? get('users', id) : null; }
  const companyOf = uid_ => find('companies', c => c.ownerId === uid_);

  async function seed() {
    s = empty();
    const mk = async (name, email, pass) => { const salt = uid(); return insert('users', { name, email, salt, pass: await hash(pass, salt) }); };
    const logo = (t, c) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" rx="22" fill="${c}"/><text x="48" y="60" font-family="Arial" font-size="34" font-weight="700" fill="#fff" text-anchor="middle">${t}</text></svg>`);
    const pic = (t, c) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="${c}"/><circle cx="330" cy="60" r="90" fill="#fff" opacity=".08"/><rect x="0" y="230" width="400" height="70" fill="#000" opacity=".12"/><text x="24" y="276" font-family="Arial" font-size="26" font-weight="700" fill="#fff">${t}</text></svg>`);
    const u = [];
    for (const [n, e] of [['Aziz Karimov', 'aziz@demo.uz'], ['Dilnoza Rahimova', 'dilnoza@demo.uz'], ['Rustam Aliyev', 'rustam@demo.uz'], ['Sardor Yusupov', 'sardor@demo.uz'], ['Malika Ergasheva', 'malika@demo.uz'], ['Bekzod Tursunov', 'bekzod@demo.uz'], ['Sergey Ivanov', 'sergey@demo.uz']]) u.push(await mk(n, e, 'demo123'));
    const co = (i, o) => insert('companies', Object.assign({ ownerId: u[i].id, phone: '+998 90 000 00 0' + i, email: u[i].email, country: 'Uzbekistan', website: '', verified: true }, o));
    const c = [
      co(0, { name: 'Namangan Textile', logo: logo('NT', '#0e7490'), industry: 'textile', type: 'manufacturer', city: 'Namangan', stir: '305123456', about: 'Cotton fabric and knitwear producer with own dyeing line.', produces: 'cotton fabric, knit fabric, t-shirts', needs: 'cotton yarn, dyes, chemicals, packaging' }),
      co(1, { name: 'Uzmetkombinat Trade', logo: logo('UM', '#475569'), industry: 'metal', type: 'supplier', city: 'Bekabad', stir: '201987654', about: 'Steel sheet, rebar and metal profiles. Wholesale supply across Central Asia.', produces: 'steel sheet, rebar, metal profile', needs: 'scrap metal, coal' }),
      co(2, { name: 'Tashkent Build Group', logo: logo('TB', '#b45309'), industry: 'construction', type: 'buyer', city: 'Tashkent', stir: '303111222', about: 'General contractor: residential and industrial construction.', produces: 'construction services', needs: 'rebar, cement, steel sheet, bricks, wood' }),
      co(3, { name: 'EcoPlast Recycling', logo: logo('EP', '#15803d'), industry: 'plastic', type: 'recycler', city: 'Samarkand', stir: '307444555', about: 'Recycles PET and PE waste into granules.', produces: 'PET granules, PE granules', needs: 'plastic waste, PET bottles, PE film' }),
      co(4, { name: 'Silk Road Logistics', logo: logo('SL', '#7c3aed'), industry: 'other', type: 'logistics', city: 'Tashkent', stir: '309666777', about: 'FTL/LTL trucking, reefer and container transport across CIS.', produces: 'freight transport', needs: '' }),
      co(5, { name: 'Fergana Chem', logo: logo('FC', '#be123c'), industry: 'chemical', type: 'manufacturer', city: 'Fergana', stir: '304222333', about: 'Textile dyes and industrial chemicals.', produces: 'dyes, chemicals, caustic soda', needs: 'packaging, plastic canisters' }),
      co(6, { name: 'Moscow Textile Trade', logo: logo('MT', '#4338ca'), industry: 'textile', type: 'buyer', city: 'Moscow', country: 'Russia', stir: '207445566', verified: false, about: 'Wholesale buyer of fabrics and garments for retail chains in Russia.', produces: 'wholesale distribution', needs: 'cotton fabric, t-shirts, knit fabric, garments' }),
    ];
    const P = (i, col, o) => insert(col, Object.assign({ companyId: c[i].id, ownerId: u[i].id, country: 'Uzbekistan', city: c[i].city, currency: 'USD', images: [] }, o));
    P(0, 'products', { name: 'Cotton fabric (calico)', industry: 'textile', price: 5, unit: 'meter', qty: 50000, moq: 100, description: '100% cotton, 140 g/m², width 220 cm.', images: [pic('Cotton fabric', '#0e7490')] });
    P(0, 'products', { name: 'Basic cotton T-shirt', industry: 'textile', price: 3.4, unit: 'piece', qty: 20000, moq: 500, description: 'Private label available, sizes XS–3XL.', images: [pic('T-shirt', '#155e75')] });
    P(1, 'products', { name: 'Steel sheet 2 mm', industry: 'metal', price: 720, unit: 'ton', qty: 300, moq: 5, description: 'Hot-rolled steel sheet, GOST 19903.', images: [pic('Steel sheet', '#475569')] });
    P(5, 'products', { name: 'Reactive textile dyes', industry: 'chemical', price: 9, unit: 'kg', qty: 8000, moq: 50, description: '30+ colors for cotton dyeing.', images: [pic('Dyes', '#be123c')] });
    P(3, 'products', { name: 'Recycled PET granules', industry: 'plastic', price: 850, unit: 'ton', qty: 60, moq: 1, description: 'Food-grade rPET granules.', images: [pic('PET granules', '#15803d')] });
    P(1, 'materials', { name: 'Rebar A500C 12 mm', industry: 'metal', grade: 'A500C', price: 690, unit: 'ton', qty: 500, description: 'Construction rebar, certificates included.', images: [pic('Rebar', '#334155')] });
    P(5, 'materials', { name: 'Caustic soda 98%', industry: 'chemical', grade: '98%', price: 420, unit: 'ton', qty: 120, description: 'Flakes, 25 kg bags.', images: [pic('Caustic soda', '#9f1239')] });
    P(0, 'materials', { name: 'Cotton yarn Ne 30/1', industry: 'textile', grade: 'combed', price: 2.9, unit: 'kg', qty: 40000, description: 'Ring spun combed yarn, Uzbek cotton.', images: [pic('Cotton yarn', '#0369a1')] });
    P(2, 'materials', { name: 'Cement M400', industry: 'construction', grade: 'M400', price: 65, unit: 'ton', qty: 900, description: 'Portland cement, bags or bulk.', images: [pic('Cement', '#a16207')] });
    P(1, 'materials', { name: 'Rebar A500C 12 mm (bulk)', industry: 'metal', grade: 'A500C', price: 665, unit: 'ton', qty: 2000, description: 'Bulk price from 50 tons.', images: [pic('Rebar bulk', '#1e293b')] });
    P(0, 'waste', { name: 'Cotton fabric scraps', industry: 'textile', condition: 'clean', price: 0, unit: 'ton', qty: 3, description: 'Cutting room offcuts, sorted by color. Free pickup.', images: [pic('Fabric scraps', '#0891b2')] });
    P(2, 'waste', { name: 'Wood pallets and boards', industry: 'wood', condition: 'mixed', price: 20, unit: 'ton', qty: 8, description: 'Used pallets from construction site.', images: [pic('Wood pallets', '#92400e')] });
    P(1, 'waste', { name: 'Steel scrap offcuts', industry: 'metal', condition: 'clean', price: 210, unit: 'ton', qty: 25, description: 'Sheet cutting offcuts, ready for remelting.', images: [pic('Steel scrap', '#64748b')] });
    P(5, 'waste', { name: 'PE film packaging waste', industry: 'plastic', condition: 'needsSorting', price: 0, unit: 'ton', qty: 2, description: 'Stretch film from incoming raw materials.', images: [pic('PE film', '#16a34a')] });
    P(0, 'jobs', { name: 'Sewing line supervisor', industry: 'textile', salary: 700, jobType: 'full', description: '5+ years in garment production, team of 40 operators.' });
    P(2, 'jobs', { name: 'Welder (6th grade)', industry: 'construction', salary: 900, jobType: 'contract', description: 'Structural steel welding, NAKS certificate preferred.' });
    P(3, 'jobs', { name: 'Extruder operator', industry: 'plastic', salary: 550, jobType: 'full', description: 'Operating granulation line, shift work.' });
    P(4, 'specialists', { name: 'Olim Nazarov', profession: 'Logistics manager', industry: 'other', experience: 8, salary: 1200, skills: 'customs, FTL, CIS routes, 1C', description: 'Built transport department for 3 exporters.' });
    P(3, 'specialists', { name: 'Gulnora Saidova', profession: 'Textile technologist', industry: 'textile', experience: 10, salary: 1000, skills: 'knitting, dyeing, quality control', description: 'Ex-chief technologist of a 300-person knitting mill.' });
    P(2, 'specialists', { name: 'Jasur Qodirov', profession: 'Welder', industry: 'metal', experience: 6, salary: 850, skills: 'MIG/MAG, TIG, structural steel', description: 'Industrial and construction welding.' });
    P(4, 'logistics', { name: 'Tashkent → Moscow, 20 t trucks', industry: 'other', kind: 'offer', vehicle: 'truck20', from: 'Tashkent', to: 'Moscow', price: 3200, capacity: 20, description: 'Weekly departures, GPS tracking, CMR insurance.' });
    P(4, 'logistics', { name: 'Reefer trucks across Uzbekistan', industry: 'food', kind: 'offer', vehicle: 'reefer', from: 'Tashkent', to: 'Any city', price: 1.1, capacity: 18, description: 'Price per km. Temperature −20…+20 °C.' });
    P(0, 'logistics', { name: '18 t of fabric to Almaty', industry: 'textile', kind: 'request', vehicle: 'truck20', from: 'Namangan', to: 'Almaty', price: 1500, capacity: 18, description: 'Rolls on pallets, needed next week.' });
    const st = (i, o) => insert('stock', Object.assign({ companyId: c[i].id }, o));
    const s1 = st(0, { name: 'Cotton yarn Ne 30/1', sku: 'RM-001', kind: 'raw', qty: 4200, unit: 'kg', minLevel: 5000 });
    const s2 = st(0, { name: 'Cotton fabric (calico)', sku: 'FG-010', kind: 'product', qty: 18500, unit: 'meter', minLevel: 3000 });
    st(0, { name: 'Reactive dyes (black)', sku: 'RM-014', kind: 'raw', qty: 320, unit: 'kg', minLevel: 100 });
    insert('moves', { stockId: s1.id, companyId: c[0].id, dir: 'in', qty: 6000, note: 'Supplier delivery', by: u[0].id });
    insert('moves', { stockId: s1.id, companyId: c[0].id, dir: 'out', qty: 1800, note: 'Knitting shop', by: u[0].id });
    insert('moves', { stockId: s2.id, companyId: c[0].id, dir: 'out', qty: 1500, note: 'Order #A-114', by: u[0].id });
    insert('requests', { fromCompanyId: c[2].id, toCompanyId: c[1].id, fromUserId: u[2].id, toUserId: u[1].id, message: 'We need 300 t of rebar monthly for 2027 projects.', status: 'accepted' });
    insert('requests', { fromCompanyId: c[3].id, toCompanyId: c[0].id, fromUserId: u[3].id, toUserId: u[0].id, message: 'We can collect your fabric and film waste every week.', status: 'pending' });
    const cv = insert('convos', { members: [u[0].id, u[5].id], lastAt: now(), unread: { [u[0].id]: 1 } });
    insert('messages', { convoId: cv.id, senderId: u[5].id, text: 'Hello! We have a new batch of reactive dyes. Interested?' });
    save();
  }
  async function init() { load(); if (!s.users.length) await seed(); }
  async function reset() { logout(); ss.del('ihapp_out'); await seed(); }
  return { init, reload: load, reset, all, get, find, insert, update, remove, removeWhere, register, login, logout, me, startSession, companyOf, uid, now };
})();
