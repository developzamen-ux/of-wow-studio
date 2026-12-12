/* OF WOW: Abady-style quick buy on EVERY category page (not only PUBG).
   Append to the END of the dashboard custom JS, after tile-routes.js.
   Built from the category's own products (salla.api), so new categories and
   price changes show up by themselves. The 4 PUBG pages keep their own page. */
(() => {
  'use strict';
  const base = '/of-wow-preview';
  if (!location.pathname.startsWith(base + '/')) return;
  const m = /\/c(\d+)\/?$/.exec(decodeURIComponent(location.pathname));
  if (!m) return;
  const catId = m[1];
  const own = window.__owId || (x => x);
  if (['1573714062', '742342933', '1381114388', '1044187667'].map(own).includes(catId)) return;

  const UNITS = { 'شدة': 'شدة', 'شدات': 'شدة', 'شده': 'شدة', 'ماسة': 'ماسة', 'ماسه': 'ماسة', 'ألماس': 'ألماس', 'الماس': 'ألماس', 'ذهب': 'ذهب', 'جوهرة': 'جوهرة', 'بوند': 'بوند', 'عملة': 'عملة' };
  const UNIT_WORDS = Object.keys(UNITS).join('|');
  const NAMES_SHOWN = 12;
  const fmt = raw => { const n = Number(String(raw).replace(/,/g, '')); return Number.isFinite(n) ? n.toLocaleString('en-US') : null; };

  // "2125 شدة" or "يلا لودو 830 ماسة" → { value: "2,125", unit: "شدة" }
  const amountLabel = name => {
    const lead = /^\s*(\d[\d,]*(?:\.\d+)?)\s*(.*)$/.exec(name);
    if (lead) { const v = fmt(lead[1]); return v ? { value: v, unit: (lead[2].trim().split(/\s+/)[0] || '') } : null; }
    const offer = new RegExp('^(.*?)[\\s\\-–]*(\\d[\\d,.]*)\\s*(' + UNIT_WORDS + ')(?:[\\s\\-–].*)?$').exec(name);
    if (offer) { const v = fmt(offer[2].replace(/\.(?=\d{3}\b)/g, '')); return v ? { value: v, unit: offer[3] } : null; }
    return null;
  };
  // Drop the words most names share ("بطاقة ايتونز"), keep what tells them apart.
  const shortNames = names => {
    if (names.length < 3) return names;
    const split = n => n.replace(/(\d)(?=[^\d\s.,])/g, '$1 ').replace(/([^\d\s.,$])(?=\d)/g, '$1 ').split(/\s+/).filter(w => w && !/^[-–—|()]$/.test(w));
    const words = names.map(split), counts = new Map();
    for (const l of words) for (const w of new Set(l)) counts.set(w, (counts.get(w) || 0) + 1);
    const keep = w => /\d|^(?:ريال|ر\.س|دولار|\$|يورو|درهم)$/.test(w);
    return words.map((l, i) => l.filter(w => !((counts.get(w) || 0) >= names.length * 0.6 && !keep(w))).join(' ') || names[i]);
  };
  const question = items => {
    const counts = new Map();
    for (const p of items) { const u = UNITS[amountLabel(p.name)?.unit || '']; if (u) counts.set(u, (counts.get(u) || 0) + 1); }
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    if (!top || top[1] < items.length / 2) return items.filter(p => /بطاق|كرت|card/i.test(p.name)).length >= items.length / 2 ? 'أي بطاقة تبي؟' : 'وش تبي؟';
    return 'كم ' + top[0] + ' تبي؟';
  };
  const money = v => { const n = Number(v); return (Number.isFinite(n) ? n.toFixed(2).replace(/\.00$/, '') : v) + ' ر.س'; };
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  const css = `
.owcq{direction:rtl;margin:0 0 18px;font-family:inherit;color:#24163a}
.owcq-hero{display:flex;align-items:center;gap:12px;padding:14px;border-radius:16px;background:linear-gradient(135deg,#3b2460,#5a3a8a);color:#fff;margin-bottom:12px}
.owcq-hero img{width:58px;height:58px;border-radius:14px;object-fit:cover;background:#fff;flex:none}
.owcq-hero h1{font-size:18px;font-weight:850;margin:0;line-height:1.35}
.owcq-hero p{margin:3px 0 0;font-size:12px;color:#eadbf4}
.owcq-card{background:#fff;border:1px solid #e9dff2;border-radius:16px;padding:14px}
.owcq-q{font-size:15px;font-weight:850;margin:0 0 10px}.owcq-q span{color:#8a74a8;font-weight:700;margin-inline-end:4px}
.owcq-pills{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.owcq-pills.is-named{grid-template-columns:repeat(2,minmax(0,1fr))}
@media(min-width:768px){.owcq-pills{grid-template-columns:repeat(6,minmax(0,1fr))}.owcq-pills.is-named{grid-template-columns:repeat(4,minmax(0,1fr))}}
.owcq-pill{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:58px;padding:8px 4px;border:1.5px solid #e3d8ee;border-radius:12px;background:#faf8fd;color:#24163a;font:inherit;cursor:pointer;text-align:center}
.owcq-pill b{font-size:15px;font-weight:850;line-height:1.2;overflow-wrap:anywhere}
.owcq-pills.is-named .owcq-pill b{font-size:12.5px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.owcq-pill img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:9px;margin-bottom:4px;background:#fff}
.owcq-pill small{font-size:11px;color:#6d5a86}
.owcq-pill[aria-pressed=true]{border-color:#53357f;background:#53357f;color:#fff}.owcq-pill[aria-pressed=true] small{color:#eadbf4}
.owcq-pill.is-out{opacity:.45;cursor:not-allowed}.owcq-pill.is-out small{color:#b4232c}
.owcq-more{display:block;width:100%;margin-top:8px;padding:9px;border:0;border-radius:10px;background:#f1ebf8;color:#53357f;font:inherit;font-weight:800;cursor:pointer}.owcq-more[hidden]{display:none}
.owcq-confirm{margin-top:12px;padding:11px 12px;border:1.5px dashed #d1c1e0;border-radius:12px;background:#faf8fd}
.owcq-total{display:flex;justify-content:space-between;align-items:baseline;font-weight:850}.owcq-total b{font-size:18px;color:#53357f}
.owcq-line{margin:4px 0 0;font-size:12.5px;color:#5b4a73}.owcq-line.is-out{color:#b4232c}
.owcq-actions{display:grid;grid-template-columns:2fr 1fr;gap:8px;margin-top:12px}
.owcq-actions button{min-height:48px;border-radius:12px;font:inherit;font-weight:850;cursor:pointer;border:0}
.owcq-buy{background:#f5c542;color:#2b1a45}.owcq-cart{background:#efe7f8;color:#53357f}
.owcq-actions button:disabled{opacity:.5;cursor:not-allowed}
.owcq-list-toggle{display:block;margin:12px auto 0;background:none;border:0;color:#553386;font:inherit;font-size:13px;font-weight:700;text-decoration:underline;cursor:pointer}
.owcq-hide-list{display:none!important}
html.color-mode-dark .owcq{color:#f3ecfb}html.color-mode-dark .owcq-card{background:#1d1529;border-color:#3a2d4d}
html.color-mode-dark .owcq-pill,html.color-mode-dark .owcq-confirm{background:#221a30;border-color:#3a2d4d;color:#f3ecfb}`;

  const run = async () => {
    const list = document.querySelector('salla-products-list');
    const area = list?.closest('.main-content') || list?.parentElement;
    if (!area || document.querySelector('.owcq')) return;
    let items = [];
    try {
      let page = 1;
      do {
        const r = await salla.api.request('products?source=categories&source_value[]=' + catId + '&per_page=100&page=' + page);
        items = items.concat(r?.data || []);
        page = r?.cursor?.next ? page + 1 : 0;
      } while (page && page < 6);
    } catch (e) { return; }
    items = items.filter(p => p && p.id && p.status !== 'hidden');
    if (items.length < 2) return;

    const out = p => !!(p.is_out_of_stock || p.status === 'out' || p.is_available === false);
    items.sort((a, b) => (out(a) - out(b)) || (Number(a.price) - Number(b.price)));
    const labels = items.map(p => amountLabel(p.name));
    const compact = labels.every(Boolean);
    const shorts = shortNames(items.map(p => p.name));
    let selected = items.find(p => !out(p)) || items[0];
    let showAll = false;

    const st = mk('style'); st.textContent = css; document.head.appendChild(st);
    const root = mk('section', 'owcq');
    const h1 = document.querySelector('h1');
    const name = (h1?.innerText || '').split('|').pop().replace(/\s*-\s*\d+\s*منتج.*$/, '').trim() || 'الشراء السريع';
    const hero = mk('div', 'owcq-hero');
    const img = mk('img'); img.alt = ''; img.src = (items.find(p => !out(p)) || items[0]).image?.url || '';
    const ht = mk('div'); ht.append(mk('h1', '', name), mk('p', '', items.filter(p => !out(p)).length + ' خيار متوفر · توصلك فورًا بعد الدفع'));
    hero.append(img, ht);
    const card = mk('div', 'owcq-card');
    const q = mk('h2', 'owcq-q'); q.append(mk('span', '', 'الفئة.'), document.createTextNode(question(items)));
    const pills = mk('div', 'owcq-pills' + (compact ? '' : ' is-named'));
    const more = mk('button', 'owcq-more'); more.type = 'button';
    const confirm = mk('div', 'owcq-confirm');
    const actions = mk('div', 'owcq-actions');
    const buy = mk('button', 'owcq-buy', 'اشترِ الآن'); buy.type = 'button';
    const toCart = mk('button', 'owcq-cart', 'أضف للسلة'); toCart.type = 'button';
    actions.append(buy, toCart);
    const toggle = mk('button', 'owcq-list-toggle', 'عرض المنتجات بالتفصيل'); toggle.type = 'button';
    card.append(q, pills, more, confirm, actions);
    root.append(hero, card, toggle);

    const draw = () => {
      pills.replaceChildren();
      const shown = compact || showAll ? items : items.slice(0, NAMES_SHOWN);
      shown.forEach(p => {
        const i = items.indexOf(p), b = mk('button', 'owcq-pill' + (out(p) ? ' is-out' : ''));
        b.type = 'button';
        b.setAttribute('aria-pressed', String(p === selected && !out(p)));
        if (!compact && p.image?.url) { const im = mk('img'); im.src = p.image.url; im.alt = ''; im.loading = 'lazy'; b.append(im); }
        b.append(mk('b', '', compact ? labels[i].value : shorts[i]), mk('small', '', out(p) ? 'نفدت' : money(p.price)));
        b.title = p.name;
        b.addEventListener('click', () => { if (out(p)) return; selected = p; draw(); });
        pills.append(b);
      });
      more.hidden = compact || items.length <= NAMES_SHOWN;
      more.textContent = showAll ? 'عرض أقل' : 'عرض كل الخيارات (' + items.length + ')';
      const lab = labels[items.indexOf(selected)];
      const what = lab ? lab.value + ' ' + (UNITS[lab.unit] || lab.unit) : selected.name;
      const tot = mk('div', 'owcq-total'); tot.append(mk('span', '', 'المجموع'), mk('b', '', money(selected.price)));
      let line;
      if (items.every(out)) line = mk('p', 'owcq-line is-out', 'كل الفئات نافدة حاليًا، ترجع قريب.');
      else if (out(selected)) line = mk('p', 'owcq-line is-out', 'هذي الفئة نافدة حاليًا، اختر فئة ثانية.');
      else if (selected.has_options) line = mk('p', 'owcq-line', what + '، تكمل بياناتك (مثل الآيدي) في الخطوة الجاية.');
      else line = mk('p', 'owcq-line', what + '، توصلك فورًا بعد الدفع.');
      confirm.replaceChildren(tot, line);
      buy.disabled = toCart.disabled = out(selected);
    };
    more.addEventListener('click', () => { showAll = !showAll; draw(); });
    const add = async go => {
      if (out(selected)) return;
      if (selected.has_options) { location.assign(selected.url); return; }
      buy.disabled = toCart.disabled = true;
      try {
        await salla.cart.addItem({ id: selected.id, quantity: 1 });
        if (go) location.assign(salla.url.get('cart'));
      } catch (e) { /* Salla shows its own error toast */ }
      buy.disabled = toCart.disabled = out(selected);
    };
    buy.addEventListener('click', () => add(true));
    toCart.addEventListener('click', () => add(false));
    toggle.addEventListener('click', () => {
      const hidden = area.classList.toggle('owcq-hide-list');
      toggle.textContent = hidden ? 'عرض المنتجات بالتفصيل' : 'إخفاء المنتجات';
    });
    draw();
    area.classList.add('owcq-hide-list');
    area.parentElement.insertBefore(root, area);
  };

  const start = (tries = 0) => {
    if (window.salla?.api?.request && document.querySelector('salla-products-list')) return run();
    if (tries < 60) setTimeout(() => start(tries + 1), 200);
  };
  start();
})();
