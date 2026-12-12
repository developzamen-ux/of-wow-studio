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

/* الرئيسية: شكل مربعات الأقسام زي عبادي (الصورة تملأ المربع بدون ظل).
   الرئيسية داخل shadow root، فلازم نحط الستايل جوّاه. التصفية بالتبويبات شغالة أصلا ولم تتغير. */
(() => {
  const css = `@media (max-width: 767px) {
  #grid { row-gap: 16px; }
  #grid .tile { background: transparent; box-shadow: none; border-radius: 18px; }
  #grid .tile img { object-fit: cover; }
  #grid button > span:last-child { font-size: 12px; font-weight: 700; }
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
