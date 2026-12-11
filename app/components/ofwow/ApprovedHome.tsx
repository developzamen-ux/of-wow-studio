import { useEffect, useRef } from 'react';
import { useNavigate } from '@salla.sa/twilight-theme-engine/providers';
import { mountApprovedHome } from './approved-home';
import { categoryUrl, internalStoreUrl, modes, routes } from './catalog';
export function ApprovedHome(){
  const host=useRef<HTMLDivElement>(null);
  const nav=useNavigate();
  const navRef=useRef(nav);navRef.current=nav;
  useEffect(()=>{
    if(!host.current)return;
    return mountApprovedHome(host.current,(target:string)=>{
      const match=/^c(\d+)(#.*)?$/.exec(target);
      if(match){const mode=modes.find(m=>routes[m].id===match[1]);if(mode)navRef.current(categoryUrl(mode)+(match[2]||''));return;}
      navRef.current(internalStoreUrl(target));
    },()=>{
      const widget=document.querySelector('header salla-user-menu');
      const trigger=widget?.querySelector<HTMLElement>('.s-user-menu-trigger button,.s-user-menu-login-btn,.s-user-menu-trigger');
      trigger?.click();
    });
  },[]);
  return <div ref={host} className="owr-approved-host" dir="rtl" />;
}
