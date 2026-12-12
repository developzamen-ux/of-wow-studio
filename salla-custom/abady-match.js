/* OF WOW: عنوان "الفئة. كم شدة تبي؟" بلونين زي عبادي (صفحات الشدات).
   يوضع بعد JS التخصيص الحالي. لا يغير السلة ولا الباقات، يقسم نص العنوان فقط. */
(() => {
  if (window.__owAbadyMatch) return;
  window.__owAbadyMatch = true;
  const split = () => {
    for (const choices of document.querySelectorAll('#owb-batch .owb-choices')) {
      const step = choices.closest('.owb-card')?.querySelector('.owb-step');
      if (!step || step.querySelector('.ow-step-q')) continue;
      const t = [...step.childNodes].find(n => n.nodeType === 3 && /[،.]/.test(n.nodeValue));
      const m = t && t.nodeValue.match(/^\s*([^،.]+)[،.]\s*(.+?)\s*$/);
      if (!m) continue;
      const lead = document.createElement('span');
      lead.className = 'ow-step-lead';
      lead.textContent = m[1].trim() + '.';
      const q = document.createElement('span');
      q.className = 'ow-step-q';
      q.textContent = ' ' + m[2];
      t.replaceWith(lead, q);
    }
  };
  let queued = false;
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; split(); });
  };
  split();
  new MutationObserver(queue).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
})();

/* الرئيسية: مربعات الأقسام زي عبادي (أيقونة تطبيق نظيفة).
   صور الأقسام فيها إطار رمادي وشريط اسم تحت (قالب 1000×1000: الرسمة من 40 إلى 965 أفقيًا
   ومن 35 إلى 808 عموديًا)، فنكبّر الصورة 130% ونقصّ على الرسمة فقط، والاسم يبقى تحت المربع.
   الرئيسية داخل shadow root، فلازم نحط الستايل جوّاه. التصفية بالتبويبات لم تتغير. */
(() => {
  const css = `@media (max-width: 767px) {
  #grid { row-gap: 14px; }
  #grid .tile { position: relative; overflow: hidden; border-radius: 20px; background: #efeaf7;
    box-shadow: 0 6px 16px -8px rgba(32, 23, 71, .35); }
  #grid .tile img { position: absolute; max-width: none; width: 130%; height: 130%;
    top: -4.8%; left: -15.3%; object-fit: fill; border-radius: 0; }
  #grid button > span:last-child { font-size: 12.5px; font-weight: 700; line-height: 1.35; margin-top: 2px; }
}`;
  const apply = () => {
    const sr = document.getElementById('ow-calm-home')?.shadowRoot;
    if (!sr || sr.getElementById('ow-abady-home')) return;
    const s = document.createElement('style');
    s.id = 'ow-abady-home';
    s.textContent = css;
    sr.appendChild(s);
  };
  apply();
  new MutationObserver(apply).observe(document.documentElement, { childList: true, subtree: true });
})();
