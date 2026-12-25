import { useEffect, useState } from 'react';
import { PLAN_TIERS } from '../data/plansData';
import type {AuthUser} from '../types';
import { tr } from '../lib/language';

type Public = { prices: Record<'standard'|'advance'|'professional',number>; maintenance:boolean; message:string };
type Config = Public & { promos: {code:string; percent:number}[] };
type Sale = {date:string; usd:number};

export function useConfig() {
  const [state,setState]=useState<Public>();
  useEffect(()=>{
    let active=true;
    const load=async()=>{
      try {
        const res=await fetch('/api/studio/config',{cache:'no-store'});
        if (!res.ok || !active) return;
        const data:Public=await res.json();
        for (const plan of PLAN_TIERS) {
          plan.priceMonthly=data.prices[plan.id];
          plan.priceLabel='$'+plan.priceMonthly+tr('/ខែ','/mo');
        }
        setState(old=>JSON.stringify(old)===JSON.stringify(data)?old:data);
      } catch { /* retain last known settings */ }
    };
    void load();
    const timer=setInterval(load,30000);
    window.addEventListener('studio-config',load);
    return ()=>{active=false; clearInterval(timer); window.removeEventListener('studio-config',load);};
  },[]);
  return state;
}

export function AvatarEditor({user}:{user:AuthUser}) {
  const [message,status]=useState('');
  async function save(file?:File){
    try {
      let avatar='';
      if(file){
        if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5*1024*1024) throw Error('JPG, PNG, WebP · 5 MB max');
        const image=await createImageBitmap(file);
        const canvas=document.createElement('canvas');
        canvas.width=canvas.height=192;
        const size=Math.min(image.width,image.height);
        canvas.getContext('2d')!.drawImage(image,(image.width-size)/2,(image.height-size)/2,size,size,0,0,192,192);
        image.close();
        avatar=canvas.toDataURL('image/jpeg',0.85);
      }
      const res=await fetch('/api/user/avatar',{method:'POST',headers:{Authorization:'Bearer '+user.token,'Content-Type':'application/json'},body:JSON.stringify({avatar})});
      if(!res.ok) throw Error('Avatar update failed');
      const data=await res.json();
      window.dispatchEvent(new CustomEvent('studio-avatar',{detail:data.user}));
      status('✓');
    }catch(e){status(String(e))}
  }
  return <div className="flex flex-wrap items-center gap-2 px-3 pb-2 text-xs">
    <label className="cursor-pointer text-blue-600 dark:text-blue-300">{tr('ប្ដូររូបគណនី','Change picture')}
      <input type="file" className="sr-only" accept="image/png,image/jpeg,image/webp" onChange={e=>{const f=e.target.files?.[0]; if(f)void save(f);e.target.value=''}}/>
    </label>
    {user.avatar && <button onClick={()=>save()}>{tr('លុប','Remove')}</button>}
    <span role="status">{message}</span>
  </div>
}

function Revenue({sales}:{sales:Sale[]}) {
  const [unit,set]=useState(10);
  const local=(date:Date)=>date.toLocaleDateString('sv-SE',{timeZone:'Asia/Phnom_Penh'});
  const today=local(new Date());
  const totals=new Map<string,number>();
  for(const sale of sales){
    const key=local(new Date(sale.date)).slice(0,unit);
    totals.set(key,(totals.get(key)||0)+sale.usd);
  }
  const bars=Array.from({length:unit===10?7:unit===7?12:5},(_,i)=>{
    const date=new Date(today+'T12:00:00Z');
    if(unit===10) date.setUTCDate(date.getUTCDate()+i-6);
    if(unit===7) date.setUTCMonth(date.getUTCMonth()+i-11,1);
    if(unit===4) date.setUTCFullYear(date.getUTCFullYear()+i-4);
    const key=local(date).slice(0,unit);
    return {key,value:totals.get(key)||0};
  });
  const max=Math.max(1,...bars.map(b=>b.value));
  return <div>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="font-bold">{tr('ចំណូល','Revenue')} · USD {bars.reduce((a,b)=>a+b.value,0).toFixed(2)}</h2>
      <select className="px-3 text-sm" value={unit} onChange={e=>set(+e.target.value)}>
        <option value={10}>{tr('៧ ថ្ងៃ','7 days')}</option><option value={7}>{tr('១២ ខែ','12 months')}</option><option value={4}>{tr('៥ ឆ្នាំ','5 years')}</option>
      </select>
    </div>
    <div className="flex gap-2 overflow-x-auto py-4 text-center text-xs tabular-nums">
      {bars.map(b=><div className="flex min-w-16 flex-1 flex-col justify-end gap-2" key={b.key}>
        <strong>{b.value.toFixed(2)}</strong><div className="mx-auto w-2/3 rounded-t-md bg-blue-600" style={{height:Math.max(2,110*b.value/max)}}/>
        <span>{unit===10?b.key.slice(5):b.key}</span>
      </div>)}
    </div>
    <small>{tr('ការទូទាត់ដែលបានអនុម័ត','Approved payments')} · Asia/Phnom_Penh</small>
  </div>
}

export function Controls({token}:{token:string}){
  const [settings,set]=useState<Config>();
  const [sales,rows]=useState<Sale[]>([]);
  const [message,status]=useState('');
  const [busy,wait]=useState(false);
  async function sync(value?:Config){
    wait(true);status('');
    try{
      const res=await fetch('/api/admin/console',{method:value?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(value)});
      const data=await res.json();
      if(!data.ok)throw Error(data.error);
      set(data.settings);rows(data.revenue);
      if(value){status(tr('បានរក្សាទុក','Saved'));window.dispatchEvent(new Event('studio-config'))}
    }catch(e){status(String(e))}finally{wait(false)}
  }
  useEffect(()=>{void sync()},[token]);
  if(!settings)return <div role="status" className="rounded-xl bg-blue-500/10 p-5">{message||'…'}</div>;
  return <section className="space-y-5 rounded-2xl border border-slate-400/25 bg-white p-5 dark:bg-[#0c1633]">
    <Revenue sales={sales}/>
    <form className="space-y-4 border-t border-slate-400/20 pt-5 text-sm" onSubmit={e=>{
      e.preventDefault();
      if(confirm(tr('រក្សាទុក និងអនុវត្តចំពោះអ្នកប្រើទាំងអស់?','Apply settings and announcement to all users?')))void sync(settings)
    }}>
      <h2 className="font-bold">{tr('តម្លៃកញ្ចប់','Plan prices')} · USD / 30 days</h2>
      <div className="grid gap-3 sm:grid-cols-3">{PLAN_TIERS.map(p=><label key={p.id}>{p.name}
        <input className="mt-1 w-full rounded-xl border border-slate-400/30 bg-transparent p-3" type="number" required min="1" max="9999" step=".01" value={settings.prices[p.id]||''} onChange={e=>set({...settings,prices:{...settings.prices,[p.id]:+e.target.value}})}/>
      </label>)}</div>
      <button type="button" disabled={settings.promos.length>=50} className="font-bold text-blue-600 dark:text-blue-300" onClick={()=>set({...settings,promos:[...settings.promos,{code:'',percent:10}]})}>+ {tr('បង្កើតកូដបញ្ចុះតម្លៃ','Add promo code')}</button>
      {settings.promos.map((p,i)=><div className="flex items-center gap-2" key={i}>
        <input className="min-w-0 flex-1 border border-slate-400/30 bg-transparent p-2" aria-label="Promo code" required pattern="[A-Z0-9_\-]{3,24}" placeholder="SAVE10" value={p.code} onChange={e=>set({...settings,promos:settings.promos.map((v,j)=>j===i?{...v,code:e.target.value.toUpperCase()}:v)})}/>
        <input aria-label="Discount %" type="number" className="w-16 border border-slate-400/30 bg-transparent p-2" min="1" max="95" required value={p.percent||''} onChange={e=>set({...settings,promos:settings.promos.map((v,j)=>j===i?{...v,percent:+e.target.value}:v)})}/>%
        <button type="button" className="text-rose-500" onClick={()=>set({...settings,promos:settings.promos.filter((_,j)=>j!==i)})}>{tr('លុប','Remove')}</button>
      </div>)}
      <label className="block">{tr('សេចក្ដីជូនដំណឹងក្នុងវេបសាយ · លុបសារដើម្បីបិទ','Site announcement · Clear to hide')}
        <textarea className="mt-2 w-full border border-slate-400/30 bg-transparent p-3" maxLength={500} value={settings.message} onChange={e=>set({...settings,message:e.target.value})}/>
      </label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={settings.maintenance} onChange={e=>set({...settings,maintenance:e.target.checked})}/>{tr('ផ្អាកប្រើប្រាស់សម្រាប់ថែទាំ','Maintenance mode')}</label>
      <button disabled={busy} className="tf-primary rounded-xl px-5 py-3 font-bold text-white">{busy?'…':tr('រក្សាទុក និងផ្សាយ','Save & publish')}</button> <span role="status">{message}</span>
    </form>
  </section>
}
