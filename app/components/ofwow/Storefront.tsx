import { useEffect, useRef, useState } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useLocation, useNavigate } from '@salla.sa/twilight-theme-engine/providers';
import { categoryUrl, modeFor, modes, packs, routes, type Mode } from './catalog';

const pickMode = (key:string):Mode => key === 'pop' ? 'popularity' : key.startsWith('code-') ? 'codes' : key.startsWith('direct-') ? 'direct' : 'installment';
const artwork = 'https://cdn.salla.sa/eEmzO/6rAycERPSbCzZd4HXgoB9tbmCwSCIlfn4oprvOxq.png';
const storage = 'of-wow-react-last-pack';
const nativePack = '/نشحن-لك-325-شدة-تقسيط/p309004453';

export function SpotlightHome(){
  const [tier, setTier] = useState<'games'|'cards'>('games');
  const browse=useRef<HTMLHeadingElement>(null);
  return <div className="owr-wrap" dir="rtl">
    <section className="owr-hero owr-home-hero">
      <div><span className="owr-kicker">أوف واو · بطاقات رقمية</span><h1>ألعابك وبطاقاتك<br/>في مكان واحد</h1><p>اختر لعبتك، أو تصفّح البطاقات الرقمية.</p>
        <button className="owr-action" type="button" onClick={()=>{browse.current?.focus({preventScroll:true});browse.current?.scrollIntoView({block:'start'});}}>تصفّح الأقسام <span aria-hidden="true">←</span></button>
      </div>
      <div className="owr-hero-art" aria-hidden="true"><img src={packs.find(x=>x.key==='direct-660')?.img || artwork} alt="" width="172" height="172" /></div>
    </section>
    <section className="owr-browse" aria-labelledby="owr-browse"><h2 ref={browse} id="owr-browse" tabIndex={-1}>الأقسام</h2><div className="owr-filters" aria-label="تصفية الأقسام"><button type="button" aria-pressed={tier==='games'} onClick={()=>setTier('games')}>الألعاب</button><button type="button" aria-pressed={tier==='cards'} onClick={()=>setTier('cards')}>الأكواد</button></div>
      <div className="owr-home-grid">{modes.filter(x=>tier==='games'||x==='codes').map(m=><Link to={categoryUrl(m)} preload="intent" key={m}><img loading="lazy" src={packs.find(x=>pickMode(x.key)===m)?.img} alt="" width="64" height="64"/><strong>{routes[m].label}</strong><small>{routes[m].note}</small><span aria-hidden="true">←</span></Link>)}</div>
    </section>
  </div>;
}

export function PackComparison(){
  const location=useLocation();
  const mode=modeFor(location.pathname);
  return mode ? <PackMode key={mode} mode={mode}/> : null;
}
function PackMode({mode}:{mode:Mode}) {
  const location=useLocation();
  const navigate=useNavigate();
  const review=useRef<HTMLHeadingElement>(null);
  const items=packs.filter(x=>pickMode(x.key)===mode);
  const keyFromHash = (hash: string) => hash.replace(/^#?ow-batch-/, '');
  const [optimistic,setOptimistic]=useState('');
  const [browserHash,setBrowserHash]=useState('');
  useEffect(()=>{
    const sync=()=>setBrowserHash(modeFor(window.location.pathname)===mode ? window.location.hash : '');
    sync();
    window.addEventListener('hashchange',sync);
    window.addEventListener('popstate',sync);
    return ()=>{window.removeEventListener('hashchange',sync);window.removeEventListener('popstate',sync);};
  },[mode]);
  useEffect(()=>{if(location.hash) setOptimistic('');},[location.hash]);
  const current=items.find(x=>x.key===(optimistic || keyFromHash(location.hash || browserHash))) || items[0];
  if(!current) return null;
  const choose=(key:string)=>{
    setOptimistic(key);
    try{sessionStorage.setItem(storage,key);}catch{}
    navigate(categoryUrl(mode)+'#ow-batch-'+key,{replace:true});
  };
  return <div dir="rtl" className="owr-wrap owr-category owb-root">
    <nav className="owr-crumb" aria-label="مسار الصفحة"><Link to="/">الرئيسية</Link><span aria-hidden="true">‹</span><span aria-current="page">{routes[mode].title}</span></nav>
    <section className="owb-hero"><img src={items[0]?.img} width="76" height="58" alt=""/><div><small>أوف واو · ببجي موبايل</small><h2>{mode==='direct'?'نشحنها لك':routes[mode].title}</h2><p>{mode==='codes'?'اختَر باقة واستلم كود تشحنه بنفسك':mode==='popularity'?'اختر خدمة الشعبية لحسابك داخل اللعبة':mode==='direct'?'اختر الباقة ونشحنها لحسابك عبر الآيدي':'اختر باقة الشدات المناسبة لك'}</p></div></section>
    <nav className="owb-tabs" aria-label="طرق شحن ببجي">{modes.map(m=>{const matched=mode!=='popularity'&&m!=='popularity'&&packs.find(x=>pickMode(x.key)===m&&x.amount===current.amount);return <Link key={m} to={categoryUrl(m)+(matched?'#ow-batch-'+matched.key:'')} preload="intent" aria-current={m===mode?'page':undefined}><strong>{routes[m].label}</strong><small>{routes[m].note}</small></Link>})}</nav>
    <div className="owb-layout"><section className="owb-card"><h2 className="owb-step"><span className="owb-number">1</span>{mode==='popularity'?'اختَر خدمة الشعبية':'اختَر باقة الشدات'}</h2><div className="owb-choices" style={{'--owb-packs':items.length} as React.CSSProperties}>{items.map(x=><button type="button" className="owb-option" key={x.key} aria-pressed={current.key===x.key} onClick={()=>choose(x.key)}><bdi>{x.amount}</bdi><small>{mode==='popularity'?'شعبية ببجي':'شدة ببجي'}</small></button>)}</div><p className="owb-note">اختر باقة لعرض طريقة الاستلام وما تحتاجه.</p><button type="button" className="owb-review" onClick={()=>{review.current?.focus({preventScroll:true});review.current?.scrollIntoView({block:'start'});}}>عرض تفاصيل الباقة <small>{current.amount} {mode==='popularity'?'شعبية':'شدة'}</small><span aria-hidden="true">⌄</span></button></section>
    <section className="owb-card owb-summary-card"><h2 className="owb-step" ref={review} tabIndex={-1}><span className="owb-number">2</span>راجع تفاصيل الباقة</h2><div className="owb-result"><img src={current.img} alt="" width="68" height="68"/><div><h3>{current.title}</h3><span className="owb-status">{current.key==='325'?'غير متوفرة في المعاينة':'هذه الباقة غير مفعّلة للشراء في المعاينة'}</span></div></div><dl className="owb-facts"><div><dt>اللي تستلمه</dt><dd>{mode==='codes'?`كود ببجي لباقة ${current.amount} شدة.`:mode==='popularity'?'شعبية داخل ببجي، وليست شدات أو كود.':`${current.amount} شدة ببجي تُشحن إلى حسابك، بدون كود.`}</dd></div><div><dt>اللي تحتاجه</dt><dd>{mode==='codes'?'تشحن الكود بنفسك. ما نطلب آيدي اللاعب هنا.':'معرّف اللاعب داخل ببجي.'}</dd></div></dl><details className="owb-help"><summary><span aria-hidden="true" className="owb-help-icon">؟</span><span className="owb-help-name">{mode==='codes'?'طريقة شحن الكود':'وين ألقى آيدي اللاعب؟'}</span><span aria-hidden="true" className="owb-help-chevron">⌄</span></summary><div className="owb-help-body"><p>{mode==='codes'?'استبدل الكود من وجهة الشحن المناسبة لنوعه ومنطقة حسابك.':'افتح ببجي، ادخل إلى ملفك الشخصي، وانسخ معرّف اللاعب.'}</p></div></details>{current.key==='325'&&<Link className="owb-open" to={nativePack}>تفاصيل الباقة</Link>}</section></div>
  </div>;
}

export function ContinueBrowsing(){
  const [last,setLast]=useState('');
  useEffect(()=>{try{setLast(sessionStorage.getItem(storage)||'');}catch{}},[]);
  const recent=packs.find(x=>x.key===last);
  return <div className="owr-cart-links" dir="rtl"><Link className="owr-action" to="/">متابعة التصفح</Link>{recent&&<Link to={categoryUrl(pickMode(recent.key))+'#ow-batch-'+recent.key}>ارجع إلى {recent.title}</Link>}<div className="owr-filters">{modes.map(m=><Link key={m} to={categoryUrl(m)}>{routes[m].label}</Link>)}</div></div>;
}

export function StoreLinks(){const L=useLocation();return <nav className="owr-footer" aria-label="تصفّح المتجر" dir="rtl"><strong>أوف واو</strong><div>{modes.map(m=><Link key={m} to={categoryUrl(m)} preload="intent" aria-current={modeFor(L.pathname)===m?'page':undefined}>{routes[m].label}</Link>)}<Link to="/cart">السلة</Link></div></nav>}
