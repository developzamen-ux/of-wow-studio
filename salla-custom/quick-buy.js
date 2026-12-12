/* OF WOW: الشراء السريع زي عبادي (الرئيسية، زر "تصفّح سريع" في الشريط السفلي).
   يعرض الأقسام الحقيقية من الرئيسية، ويجيب باقات القسم من سلة نفسها،
   ويضيف للسلة بـ salla.cart.api.addItem. الباقة اللي لها خيارات (مثل الآيدي) تفتح صفحتها. */
(() => {
  if (window.__owQuickBuy) return;
  window.__owQuickBuy = true;
  const BASE = () => String(window.salla?.config?.get?.('store.url') || '').replace(/\/$/, '');
  const css = `
.owq{position:fixed;inset:0;z-index:2147483000;background:#f4f3f8;color:#1d1d1f;direction:rtl;display:flex;flex-direction:column;font-family:inherit}
.owq[hidden]{display:none}
.owq *{box-sizing:border-box}
.owq-top{display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:#fff;border-bottom:1px solid #ecebf2}
.owq-top b{font-size:15px}
.owq-x{width:38px;height:38px;border-radius:50%;border:1px solid #e3e1ec;background:#fff;font-size:20px;line-height:1;color:#201747;cursor:pointer}
.owq-body{flex:1;overflow-y:auto;padding:16px 16px 190px}
.owq-h{font-size:24px;font-weight:800;margin:4px 0 4px;color:#201747}
.owq-sub{font-size:13px;color:#6e6a85;margin:0 0 14px}
.owq-search{width:100%;height:50px;border-radius:25px;border:1px solid #e3e1ec;background:#fff;padding:0 18px;font-size:14px;font-family:inherit;margin-bottom:12px}
.owq-chips{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding-bottom:4px;margin-bottom:14px}
.owq-chips::-webkit-scrollbar{display:none}
.owq-chip{flex:0 0 auto;height:40px;padding:0 16px;border-radius:20px;border:1px solid #e3e1ec;background:#fff;color:#201747;font-size:14px;font-weight:700;font-family:inherit;cursor:pointer}
.owq-chip[aria-pressed="true"]{background:#201747;border-color:#201747;color:#fff}
.owq-card{background:#fff;border:1px solid #ecebf2;border-radius:22px;padding:14px}
.owq-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px 10px}
.owq-tile{display:flex;flex-direction:column;align-items:center;gap:6px;border:0;background:none;padding:0;font-family:inherit;cursor:pointer;color:#1d1d1f;min-width:0}
.owq-frame{position:relative;display:block;width:100%;aspect-ratio:1;overflow:hidden;border-radius:18px;background:#efeaf7;box-shadow:0 6px 16px -8px rgba(32,23,71,.35)}
.owq-frame img{position:absolute;max-width:none;width:130%;height:130%;top:-4.8%;left:-15.3%;object-fit:fill}
.owq-tile span{font-size:12px;font-weight:700;line-height:1.35;text-align:center}
.owq-empty{font-size:13px;color:#6e6a85;text-align:center;padding:18px 6px}
.owq-link{border:0;background:none;padding:0;color:#553386;font:inherit;font-weight:700;text-decoration:underline;cursor:pointer}
.owq-packs.owq-packs-names{grid-template-rows:none;grid-auto-flow:row;grid-template-columns:repeat(2,minmax(0,1fr));overflow:visible}
.owq-packs-names .owq-pack{height:auto;min-height:52px;padding:8px 6px;font-size:13px;line-height:1.35}
.owq-packs-names .owq-pack bdi{white-space:normal;text-align:center}
.owq-game{display:flex;align-items:center;gap:12px;background:#f3cb48;border-radius:22px 22px 0 0;padding:14px}
.owq-game .owq-frame{flex:0 0 64px;width:64px;border-radius:16px;box-shadow:none}
.owq-game b{flex:1;font-size:19px;font-weight:800;color:#201747;line-height:1.3}
.owq-change{height:40px;padding:0 16px;border-radius:20px;border:0;background:#201747;color:#fff;font-size:13px;font-weight:700;font-family:inherit;cursor:pointer}
.owq-packs-card{border-radius:0 0 22px 22px;border-top:0}
.owq-q{font-size:18px;font-weight:800;margin:2px 0 12px;color:#221944}
.owq-q span{color:#827993}
.owq-packs{display:grid;grid-template-rows:repeat(var(--rows,2),52px);grid-auto-flow:column;grid-auto-columns:calc((100% - 16px) / 3);gap:8px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior-x:contain}
.owq-packs::-webkit-scrollbar{display:none}
.owq-packs>.owq-pack{scroll-snap-align:start}
.owq-pack{height:52px;border-radius:14px;border:1px solid #d9d7e3;background:#fff;color:#1d1d1f;font-family:inherit;font-size:15px;font-weight:700;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;padding:0 4px;min-width:0}
.owq-pack bdi{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.owq-pack small{display:none;font-size:10px;font-weight:600;margin-top:1px}
.owq-pack[aria-pressed="true"]{border:2px solid #201747;color:#201747}
.owq-pack[aria-pressed="true"] small{display:block}
.owq-dock{position:absolute;inset-inline:12px;bottom:12px;background:#fff;border:1px solid #ecebf2;border-radius:22px;box-shadow:0 -6px 24px rgba(32,23,71,.1);padding:14px}
.owq-pick{font-size:14px;font-weight:800;color:#201747}
.owq-pick small{display:block;font-size:12px;font-weight:600;color:#6e6a85;margin-top:2px}
.owq-pick.is-picked{display:flex;align-items:baseline;justify-content:space-between;gap:10px}
.owq-pick.is-picked small{flex:0 0 auto;font-size:16px;font-weight:800;color:#201747;margin:0}
.owq-row{display:flex;gap:10px;margin-top:12px}
.owq-pay{flex:1;height:50px;border-radius:25px;border:0;background:#201747;color:#fff;font-size:15px;font-weight:700;font-family:inherit;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;text-decoration:none}
.owq-add{flex:0 0 auto;height:50px;padding:0 18px;border-radius:25px;border:1px solid #e3e1ec;background:#fff;color:#201747;font-size:14px;font-weight:700;font-family:inherit;cursor:pointer}
.owq-pay:disabled,.owq-add:disabled{background:#ecebf5;color:#9a95b0;border-color:#ecebf5;cursor:default}
.owq-msg{margin-top:8px;font-size:12px;font-weight:700;color:#1f7a3d;min-height:16px}
.owq-msg.err{color:#b3261e}
@media (min-width:768px){.owq-body,.owq-dock{max-width:640px;margin-inline:auto;width:100%}.owq-dock{inset-inline:0;left:0;right:0}.owq-grid{grid-template-columns:repeat(6,minmax(0,1fr))}}`;
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  // صور الأقسام فيها إطار رمادي وشريط اسم، فنعرض الرسمة فقط داخل إطار مقصوص زي الرئيسية.
  const pic = src => { const f = el('span', 'owq-frame'); const i = el('img'); i.src = src; i.alt = ''; i.loading = 'lazy'; f.append(i); return f; };
  const home = () => document.getElementById('ow-calm-home')?.shadowRoot;
  const amount = name => { const m = String(name).match(/\d[\d,.]*/); return m ? m[0] : name; };
  const price = p => Number(p.is_on_sale && Number(p.sale_price) > 0 ? p.sale_price : p.price);
  const money = p => (Math.round(Number(p) * 100) / 100) + ' ر.س';

  let root, body, dock, pickEl, payBtn, addBtn, msg, filter = 'all', term = '', game = null, packs = [], chosen = null, busy = false;

  const tiles = () => {
    const sr = home();
    if (!sr) return [];
    const f = sr.querySelector(`[data-filter="${filter}"]`);
    if (f && f.getAttribute('aria-pressed') !== 'true') f.click();
    return [...sr.querySelectorAll('#grid button[data-cat]')].map(b => ({
      cat: b.dataset.cat,
      name: b.querySelector('span:last-child')?.textContent.trim() || '',
      img: b.querySelector('img')?.src || ''
    }));
  };

  // نعرف قسم سلة الحقيقي اللي يفتحه زر الرئيسية نفسه، بدون ما نغادر الصفحة.
  const norm = s => String(s).replace(/[-_\s]+/g, ' ').replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').trim();
  const catOf = url => { try { return (new URL(url, location.href).pathname.match(/\/c(\d+)\/?$/) || [])[1] || null; } catch (e) { return null; } };
  const resolve = async t => {
    const sr = home();
    const btn = sr?.querySelector(`#grid button[data-cat="${t.cat}"]`);
    let id = null;
    if (btn && window.navigation) {
      const h = e => { if (e.cancelable && e.navigationType !== 'traverse') { id = catOf(e.destination.url); e.preventDefault(); } };
      window.navigation.addEventListener('navigate', h);
      try { btn.click(); await new Promise(r => setTimeout(r, 60)); }
      finally { window.navigation.removeEventListener('navigate', h); }
      const panel = sr.querySelector('dialog[open]');
      if (panel) panel.close();
    }
    if (!id) {
      const n = norm(t.name);
      const links = [...document.querySelectorAll('a[href]')].filter(a => a.origin === location.origin && catOf(a.href));
      const l = links.find(a => norm(a.textContent) === n) || links.find(a => norm(decodeURIComponent(a.pathname.split('/').at(-2) || '')) === n);
      if (l) id = catOf(l.href);
    }
    return id;
  };
  const openOriginal = t => {
    close();
    home()?.querySelector(`#grid button[data-cat="${t.cat}"]`)?.click();
  };

  const setDock = () => {
    pickEl.classList.toggle('is-picked', !!chosen);
    if (!chosen) {
      pickEl.replaceChildren('لا يوجد اختيار بعد', el('small', '', game ? 'اختر الباقة للمتابعة' : 'اختر القسم للمتابعة'));
    } else {
      pickEl.replaceChildren(el('span', '', chosen.name), el('small', '', money(price(chosen))));
    }
    const ok = !!chosen && !busy;
    payBtn.disabled = !ok; addBtn.disabled = !ok;
  };

  const renderList = () => {
    game = null; chosen = null; packs = [];
    body.replaceChildren();
    body.append(el('h2', 'owq-h', 'الشراء السريع'), el('p', 'owq-sub', 'اختر اللعبة والفئة، وأضفها للسلة.'));
    const s = el('input', 'owq-search');
    s.type = 'search'; s.placeholder = 'ابحث عن لعبة أو بطاقة'; s.value = term;
    s.setAttribute('aria-label', 'ابحث عن لعبة أو بطاقة');
    const chips = el('div', 'owq-chips');
    chips.setAttribute('role', 'group');
    for (const f of home()?.querySelectorAll('[data-filter]') || []) {
      const c = el('button', 'owq-chip', f.textContent.trim());
      c.type = 'button';
      c.setAttribute('aria-pressed', String(f.dataset.filter === filter));
      c.onclick = () => { filter = f.dataset.filter; renderList(); };
      chips.append(c);
    }
    const card = el('div', 'owq-card');
    const grid = el('div', 'owq-grid');
    const fill = () => {
      const q = term.trim();
      const list = tiles().filter(t => !q || t.name.includes(q));
      grid.replaceChildren(...list.map(t => {
        const b = el('button', 'owq-tile');
        b.type = 'button';
        b.append(pic(t.img), el('span', '', t.name));
        b.onclick = () => openGame(t);
        return b;
      }));
      if (!list.length) grid.replaceChildren(el('p', 'owq-empty', 'ما لقينا شي بهذا الاسم.'));
    };
    s.oninput = () => { term = s.value; fill(); };
    fill();
    card.append(grid);
    body.append(s, chips, card);
    setDock();
  };

  const openGame = async t => {
    game = t; chosen = null; packs = [];
    body.replaceChildren();
    const head = el('div', 'owq-game');
    const ch = el('button', 'owq-change', 'تغيير'); ch.type = 'button'; ch.onclick = renderList;
    head.append(pic(t.img), el('b', '', t.name), ch);
    const card = el('div', 'owq-card owq-packs-card');
    const q = el('h3', 'owq-q'); q.append('الفئة.', el('span', '', ' كم تبي؟'));
    const box = el('div', 'owq-packs');
    card.append(q, box);
    body.append(head, card);
    box.replaceWith(Object.assign(el('p', 'owq-empty', 'جاري تحميل الباقات…'), { id: 'owq-loading' }));
    setDock();
    let list = [];
    try {
      const id = await resolve(t);
      if (id) {
        const r = await window.salla.product.api.fetch({ source: 'categories', source_value: [id], per_page: 60 });
        list = (r.data || []).filter(p => p.is_available && !p.is_out_of_stock);
      }
    } catch (e) { list = []; }
    if (game !== t) return;
    list.sort((a, b) => price(a) - price(b));
    packs = list;
    const loading = card.querySelector('#owq-loading');
    if (!list.length) {
      const p = el('p', 'owq-empty', 'ما فيه باقات جاهزة للإضافة السريعة في هذا القسم. ');
      const a = el('button', 'owq-link', 'افتح القسم'); a.type = 'button'; a.onclick = () => openOriginal(t);
      p.append(a); loading.replaceWith(p); return;
    }
    const grid = el('div', 'owq-packs');
    if (list.some(p => !/\d/.test(p.name))) grid.classList.add('owq-packs-names');
    grid.style.setProperty('--rows', list.length > 3 ? 2 : 1);
    for (const p of list) {
      const b = el('button', 'owq-pack');
      b.type = 'button';
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', `${p.name}، ${money(price(p))}`);
      const n = el('bdi', '', grid.classList.contains('owq-packs-names') ? p.name : amount(p.name));
      b.append(n, el('small', '', money(price(p))));
      b.onclick = () => {
        chosen = p; msg.textContent = ''; msg.className = 'owq-msg';
        for (const x of grid.children) x.setAttribute('aria-pressed', String(x === b));
        setDock();
      };
      grid.append(b);
    }
    loading.replaceWith(grid);
  };

  const add = async thenCart => {
    if (!chosen || busy) return;
    if (chosen.has_options) { location.assign(chosen.url); return; }
    busy = true; setDock();
    msg.className = 'owq-msg'; msg.textContent = 'جاري الإضافة…';
    try {
      await window.salla.cart.api.addItem({ id: chosen.id, quantity: 1 });
      msg.textContent = 'انضافت للسلة.';
      if (thenCart) { location.assign(window.salla?.url?.get?.('cart') || `${BASE()}/cart`); return; }
    } catch (e) {
      msg.className = 'owq-msg err';
      msg.textContent = 'ما قدرنا نضيفها، جرّب من صفحة الباقة.';
    }
    busy = false; setDock();
  };

  const build = () => {
    const st = el('style'); st.id = 'owq-style'; st.textContent = css; document.head.append(st);
    root = el('div', 'owq'); root.hidden = true;
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'الشراء السريع');
    const top = el('div', 'owq-top');
    const x = el('button', 'owq-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'إغلاق');
    x.onclick = close;
    top.append(el('b', '', 'الشراء السريع'), x);
    body = el('div', 'owq-body');
    dock = el('div', 'owq-dock');
    pickEl = el('div', 'owq-pick');
    const row = el('div', 'owq-row');
    payBtn = el('button', 'owq-pay', 'أضف وادفع'); payBtn.type = 'button'; payBtn.onclick = () => add(true);
    addBtn = el('button', 'owq-add', 'أضف للسلة'); addBtn.type = 'button'; addBtn.onclick = () => add(false);
    msg = el('div', 'owq-msg'); msg.setAttribute('aria-live', 'polite');
    row.append(payBtn, addBtn);
    dock.append(pickEl, row, msg);
    root.append(top, body, dock);
    document.body.append(root);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !root.hidden) close(); });
  };
  const open = () => {
    if (!root) build();
    filter = 'all'; term = '';
    msg.textContent = '';
    renderList();
    root.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    root.querySelector('.owq-x').focus();
  };
  function close() {
    root.hidden = true;
    document.documentElement.style.overflow = '';
    const sr = home(); sr?.querySelector('[data-filter="all"]')?.click();
  }

  const hook = () => {
    const sr = home();
    if (!sr || sr.__owqHooked) return;
    sr.__owqHooked = true;
    sr.addEventListener('click', e => {
      const q = e.target.closest && e.target.closest('.dock .quick');
      if (!q) return;
      e.preventDefault(); e.stopImmediatePropagation();
      open();
    }, true);
  };
  hook();
  new MutationObserver(hook).observe(document.documentElement, { childList: true, subtree: true });
})();
