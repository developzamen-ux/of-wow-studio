import { useEffect } from 'react';
import { useLocation, useNavigate } from '@salla.sa/twilight-theme-engine/providers';
import { useStorePath } from '../../hooks/useStorePath';

// Only read-only storefront destinations emitted by Salla's native widgets.
// Logout, checkout, unified account, downloads, and new-tab clicks keep native behavior.
const exact = /^\/(?:account\/(?:notifications|orders|pending_orders|wishlist|profile|settings|wallet)|cart)\/?$/;
const accountPath = (href: string, storePath: (h: string) => string) => {
  const path = storePath(href);
  if (!path.startsWith('/')) return null;
  const u = new URL(path, 'http://x');
  return exact.test(u.pathname) ? u.pathname + u.search + u.hash : null;
};
export function NativeAccountLinks(){
  const navigate=useNavigate();
  const storePath=useStorePath();
  const {pathname}=useLocation();
  useEffect(()=>{
    const click=(event:MouseEvent)=>{
      if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
      const link=event.composedPath().find((e):e is HTMLAnchorElement=>e instanceof HTMLAnchorElement);
      if(!link||!link.closest('salla-user-menu,salla-cart-summary')||link.hasAttribute('download')||(link.target&&link.target!=='_self'))return;
      const to=accountPath(link.href,storePath);if(!to)return;
      event.preventDefault();
      navigate(to);
    };
    document.addEventListener('click',click,true);
    return()=>document.removeEventListener('click',click,true);
  },[navigate,storePath]);
  useEffect(()=>{
    const root=document.querySelector('#main-content');
    if(!root||!pathname.includes('/account/'))return;
    const apply=()=>{
      for(const a of root.querySelectorAll<HTMLAnchorElement>('nav.sidebar a[href]')){
        const target=accountPath(a.href,storePath);
        if(target&&pathname.endsWith(target))a.setAttribute('aria-current','page');
        else a.removeAttribute('aria-current');
      }
      if(!pathname.endsWith('/account/notifications'))return;
      const e=root.querySelector('.s-notifications-no-content .s-placeholder-description');
      if(e&&!e.hasAttribute('data-owr-copy')){e.setAttribute('data-owr-copy','');e.textContent='تظهر هنا تحديثات طلباتك وتنبيهات المتجر.';}
    };
    apply();const mo=new MutationObserver(apply);mo.observe(root,{childList:true,subtree:true});return()=>mo.disconnect();
  },[pathname,storePath]);
  return null;
}
