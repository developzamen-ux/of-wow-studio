import { useEffect } from 'react';
import { useLocation, useNavigate } from '@salla.sa/twilight-theme-engine/providers';
import { internalStoreUrl } from './catalog';

// Only read-only storefront destinations emitted by Salla’s native widgets.
// Logout, checkout, unified account, downloads, and new-tab clicks keep native behavior.
const exact = /^\/(?:account\/(?:notifications|orders|pending_orders|wishlist|profile|settings|wallet)|cart)\/?$/;
const normalize = (a:HTMLAnchorElement) => {
  if (a.origin!==window.location.origin && a.origin!=='https://devstore.salla.design') return null;
  const mapped=internalStoreUrl(a.href);
  const u=new URL(mapped,window.location.origin);
  const path=u.pathname.replace(/^\/of-wow-preview(?=\/|$)/,'');
  return exact.test(path) ? path+u.search+u.hash : null;
};
export function NativeAccountLinks(){
  const navigate=useNavigate();
  const {pathname}=useLocation();
  useEffect(()=>{
    const click=(event:MouseEvent)=>{
      if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
      const link=event.composedPath().find((e):e is HTMLAnchorElement=>e instanceof HTMLAnchorElement);
      if(!link||!link.closest('salla-user-menu,salla-cart-summary')||link.hasAttribute('download')||(link.target&&link.target!=='_self'))return;
      const to=normalize(link);if(!to)return;
      event.preventDefault();
      navigate(to);
    };
    document.addEventListener('click',click,true);
    return()=>document.removeEventListener('click',click,true);
  },[navigate]);
  useEffect(()=>{
    const root=document.querySelector('#main-content');
    if(!root||!pathname.includes('/account/'))return;
    const apply=()=>{
      for(const a of root.querySelectorAll<HTMLAnchorElement>('nav.sidebar a[href]')){
        const target=normalize(a);
        if(target&&pathname.endsWith(target))a.setAttribute('aria-current','page');
        else a.removeAttribute('aria-current');
      }
      if(!pathname.endsWith('/account/notifications'))return;
      const e=root.querySelector('.s-notifications-no-content .s-placeholder-description');
      if(e&&!e.hasAttribute('data-owr-copy')){e.setAttribute('data-owr-copy','');e.textContent='تظهر هنا تحديثات طلباتك وتنبيهات المتجر.';}
    };
    apply();const mo=new MutationObserver(apply);mo.observe(root,{childList:true,subtree:true});return()=>mo.disconnect();
  },[pathname]);
  return null;
}
