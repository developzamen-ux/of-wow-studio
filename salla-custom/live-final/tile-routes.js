/* OF WOW: home tiles open the store's real category instead of the
   "معاينة فقط" snapshot. Append to the END of the dashboard custom JS.
   Categories are matched by name, so this works on any store that has them;
   a tile with no matching category keeps its old behaviour. */
(() => {
  'use strict';
  if (!/^\/of-wow-preview\/?$/.test(location.pathname)) return;
  const names = {
    'نشحنها لك يلا لودو': ['نشحنها لك يلا لودو'],
    'آيتونز': ['بطاقات ايتونز', 'ايتونز'],
    'بلايستيشن': ['ستور بلايستيشن', 'بلايستيشن'],
    'قوقل بلاي سعودي': ['قوقل بلاي سعودي'],
    'روبلوكس': ['روبلوكس'],
    'ريزر قولد': ['ريزر قولد'],
    'براين روت': ['براين روت'],
    'سيارات ببجي': ['سيارات ببجي'],
    'بدلات ببجي': ['بدلات ببجي'],
    'تقسيط يلا لودو': ['تقسيط يلا لودو'],
    'تقسيط سيارات ببجي': ['تقسيط سيارات ببجي'],
    'فري فاير': ['فري فاير'],
    'تربيعة': ['تربيعة'],
    'ستيم': ['ستيم'],
    'ديلتا فورس': ['ديلتا فورس'],
    'بيقو لايف': ['بيقو لايف'],
    'زين': ['زين'],
    'STC': ['stc', 'اس تي سي'],
    'موبايلي': ['موبايلي'],
    'ان داون': ['ان داون'],
    'كملنا': ['كملنا'],
    'جواكر': ['جواكر'],
    'يلا فزعة': ['يلا فزعة'],
    'قنشن إمباكت': ['قنشن إمباكت', 'جنشن إمباكت'],
    'النجاة في الصقيع': ['النجاة في الصقيع'],
    'تقسيط سوا بلاي': ['تقسيط سوا بلاي', 'سوا بلاي'],
  };
  const norm = s => String(s || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
  const urls = new Map();
  const walk = list => (list || []).forEach(c => {
    const k = norm(c.name);
    if (k && c.url && !urls.has(k)) urls.set(k, c.url);
    walk(c.sub_categories);
  });
  const load = () => {
    if (!window.salla?.api?.request) return setTimeout(load, 300);
    salla.api.request('categories?per_page=100').then(r => walk(r?.data)).catch(() => {});
  };
  load();
  const target = tile => {
    for (const n of names[tile] || []) { const u = urls.get(norm(n)); if (u) return u; }
    return null;
  };
  const bind = root => root.addEventListener('click', ev => {
    const b = ev.target.closest?.('button');
    if (!b || b.classList.contains('package')) return;
    const u = target((b.innerText || '').trim().replace(/\s+/g, ' '));
    if (!u) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    location.assign(u);
  }, true);
  const wait = (tries = 0) => {
    const sr = document.getElementById('ow-calm-home')?.shadowRoot;
    if (sr) return bind(sr);
    if (tries < 80) setTimeout(() => wait(tries + 1), 150);
  };
  wait();
})();
