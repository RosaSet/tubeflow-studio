import {useEffect, useState} from 'react';
import {Clock, Lock} from 'lucide-react';
import type {AuthUser} from '../types';
import {DAY,remaining} from '../lib/subscription';
import {english,tr} from '../lib/language';

export function Subscription({user,offset,renew}:{user:AuthUser; offset:number; renew:()=>void}) {
  const [,tick]=useState(0);
  const end=Date.parse(user.paidUntil||'');
  const left=end-Date.now()-offset;
  const expired=!user.paid || !(left>0);
  useEffect(()=>{
    if(expired || user.role==='admin') return;
    const id=setInterval(()=>tick(n=>n+1),1000);
    return ()=>clearInterval(id);
  },[expired,user.role]);
  if(user.role==='admin'||(!user.paidUntil && !user.paid))return null;
  const labels=english?['Days','Hours','Min','Sec']:['ថ្ងៃ','ម៉ោង','នាទី','វិនាទី'];
  return <section className={'mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 shadow-sm '+(expired?'border-rose-500/40 bg-rose-500/10':'border-blue-500/20 bg-white dark:bg-[#0c1633]')}>
    <div className="flex min-w-0 items-center gap-3">
      <span className={'grid size-10 shrink-0 place-items-center rounded-xl '+(expired||left<3*DAY?'bg-rose-500/10 text-rose-500':'bg-blue-500/10 text-blue-600 dark:text-blue-300')}>
        {expired?<Lock size={20}/>:<Clock size={20}/>}
      </span>
      <div>
        <h2 className="text-sm font-extrabold">{expired?tr('កញ្ចប់ផុតកំណត់ · មុខងារត្រូវបានចាក់សោ','Plan expired · Tools locked'):user.plan}</h2>
        <p className="text-xs text-slate-600 dark:text-slate-300">{expired?tr('សូមបន្តកញ្ចប់ដើម្បីប្រើមុខងារឡើងវិញ។','Renew to unlock your tools.'):
          tr('ផុតកំណត់នៅ ','Expires ')+new Date(end).toLocaleString(english?'en-GB':'km-KH',{dateStyle:'medium',timeStyle:'short'})}</p>
      </div>
    </div>
    {!expired && <div role="timer" aria-label={tr('ពេលនៅសល់','Time remaining')} className="grid min-w-[196px] flex-1 grid-cols-4 gap-1.5 sm:max-w-64">
      {remaining(left).map((value,i)=><div key={labels[i]} className={'rounded-xl px-1 py-1 text-center '+(left<3*DAY?'bg-rose-500/10 text-rose-700 dark:text-rose-300':'bg-blue-500/10 text-blue-800 dark:text-blue-200')}>
        <strong className="block text-lg font-extrabold tabular-nums">{value}</strong>
        <span className="text-[11px] font-bold">{labels[i]}</span>
      </div>)}
    </div>}
    <button className="tf-primary rounded-xl px-4 py-2.5 text-xs font-bold text-white" onClick={renew}>{tr('បន្តកញ្ចប់','Renew')}</button>
  </section>
}
