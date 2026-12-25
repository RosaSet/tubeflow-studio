import type {StoredUser,StoredPaymentIntent,StoredPaymentRequest} from './adminStore';
import { DAY } from '../src/lib/subscription.ts';

type Member = Pick<StoredUser,'id'|'email'|'name'|'role'|'paid'|'plan'|'paidUntil'>;
type Notice = {text:string; attempts:number; next:number; expires:number; subscription?:string; stage?:'soon'|'expired'};
export type AlertState = {
  day:string;
  checked:number;
  seen:Record<string,string>;
  queue: Notice[];
};
type Store = {
  users:Member[];
  intents:StoredPaymentIntent[];
  payments:StoredPaymentRequest[];
  telegramAlerts?:AlertState;
};
type Order = {
  amount:number; plan:string; method:string; ref:string; days:number;
  until:string; promo?:string; previous?:string|null;
};
const dateFormat = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Phnom_Penh',year:'numeric',month:'2-digit',day:'2-digit'});
const clock = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Phnom_Penh',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const day = (ms:number)=>dateFormat.format(ms);
const display = (key:string)=>key.split('-').reverse().join('/');
const when = (ms:number)=>display(day(ms))+' · '+clock.format(ms);
const money = (cents:number)=>'$'+(cents/100).toFixed(2);
const line = '━━━━━━━━━━━━━━━━━━';
const footer = '🚀 TubeFlow Post · ម៉ោងកម្ពុជា';
export const clean = (s:string)=>s.slice(0,150).replace(/[\r\n\t]/g,' ').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const who = (u:Member)=>'👤 '+clean(u.name)+'\n📧 <code>'+clean(u.email)+'</code>';
export const description = '💎 TubeFlow Pay · TubeFlow Post\nជូនដំណឹងអំពីការទូទាត់តាម Bakong KHQR និង ABA Pay ការបន្តកញ្ចប់ និងថ្ងៃផុតសិទ្ធិ។\n📊 របាយការណ៍ចំណូលរាល់ពាក់កណ្ដាលអធ្រាត្រតាមម៉ោងកម្ពុជា។';

function totals(db:Store,key:string){
  let count=0, today=0, month=0;
  function add(iso:string,usd:number){
    const time=Date.parse(iso);
    if (!Number.isFinite(time) || !Number.isFinite(usd)) return;
    const k=day(time);
    const cents=Math.round(usd*100);
    if(k===key){count++; today+=cents;}
    if(k<=key && k.slice(0,7)===key.slice(0,7))month+=cents;
  }
  for(const it of db.intents) if(it.status==='approved')add(it.approvedAt||it.createdAt,it.paidAmount??it.expectedAmount);
  for(const p of db.payments) if(p.status==='approved')add(p.approvedAt||p.createdAt,Number(p.amount.replace(/[^0-9.]/g,'')));
  return ['📊 <b>របាយការណ៍ចំណូល · '+display(key)+'</b>','🛒 ការទូទាត់ជោគជ័យ៖ '+count,
    '💵 ចំណូលប្រចាំថ្ងៃ៖ <b>'+money(today)+'</b>', '💎 ចំណូលចាប់ពីដើមខែ៖ <b>'+money(month)+'</b>'].join('\n');
}

function state(db:Store,now:number){
  return db.telegramAlerts??={day:day(now),checked:now,seen:{},queue:[]};
}
function enqueue(db:Store,now:number,lines:string[],details:Partial<Notice>={}){
  state(db,now).queue.push({text:[...lines,line,footer].join('\n'),next:now,attempts:0,expires:now+DAY,...details});
}
export function registration(db:Store,u:Member,now=Date.now()){
  enqueue(db,now,['👋 <b>អ្នកប្រើប្រាស់ថ្មីបានចុះឈ្មោះ</b>',line,who(u),'📅 '+when(now)]);
}
function duration(ms:number){
  const mins=Math.ceil(ms/60000);
  return [Math.floor(mins/1440)+' ថ្ងៃ',Math.floor(mins%1440/60)+' ម៉ោង',mins%60+' នាទី'].join(' ');
}
export function receipt(db:Store,u:Member,o:Order,now=Date.now()){
  const carry=Date.parse(o.previous||'')-now;
  const end=Date.parse(o.until);
  const renewal=carry>0 && Math.abs(end-Date.parse(o.previous!)-o.days*DAY)<1000;
  enqueue(db,now,[renewal?'🔄 <b>ការបន្តកញ្ចប់ជោគជ័យ!</b>':'🎉 <b>ការទិញកញ្ចប់ជោគជ័យ!</b>',
    line,who(u),'📦 កញ្ចប់៖ <b>'+clean(o.plan)+'</b>',
    '💰 បានទទួល៖ <b>'+money(Math.round(o.amount*100))+' USD</b> · '+o.method,
    '🎟 កូដបញ្ចុះតម្លៃ៖ '+clean(o.promo||'គ្មាន'),line,
    '📅 ទូទាត់នៅ៖ '+when(now),
    ...(renewal?['⏳ នៅសល់មុនបន្ត៖ '+duration(carry),'➕ បន្ថែម៖ '+o.days+' ថ្ងៃ','📆 សរុបនៅសល់៖ '+duration(end-now)]:['⏳ រយៈពេល៖ '+o.days+' ថ្ងៃ']),
    '📆 ផុតកំណត់៖ <b>'+when(end)+'</b>','🔖 លេខយោង៖ <code>'+clean(o.ref)+'</code>',
    '✅ បានបើកសិទ្ធិរួចរាល់',line,totals(db,day(now))]);
}

// Persist the last scan and subscription deadline so a restart cannot repeat every notice.
export function collect(db:Store,now=Date.now()){
  let changed=!db.telegramAlerts;
  const s=state(db,now);
  const key=day(now);
  if(key>s.day){
    const yesterday=day(now-DAY);
    enqueue(db,now,[totals(db,yesterday)]);
    s.day=key;
    changed=true;
  }
  for(const u of db.users){
    if(!u.paidUntil || u.role==='admin')continue;
    const end=Date.parse(u.paidUntil);
    if(!Number.isFinite(end))continue;
    const stage=end<=now?'expired':'soon';
    const id=u.id+'|'+u.paidUntil;
    if(end>now+3*DAY || s.seen[u.id]===id+stage)continue;
    if(stage==='soon' && !u.paid)continue;
    if(stage==='expired' && end<s.checked && s.seen[u.id]!==id+'soon')continue;
    enqueue(db,now,[stage==='soon'?'🟡 <b>កញ្ចប់ជិតផុតកំណត់</b>':'🔴 <b>កញ្ចប់ផុតកំណត់</b>',line,who(u),
      '📆 ផុតកំណត់៖ '+when(end),stage==='soon'?'⏳ នៅសល់៖ '+duration(end-now):'🔒 បានចាក់សោមុខងារបង់ប្រាក់'],
      {subscription:id,stage,expires:Math.min(now+DAY,stage==='soon'?end:Infinity)});
    s.seen[u.id]=id+stage;
    changed=true;
  }
  const length=s.queue.length;
  const current=new Set(db.users.filter(u=>u.paidUntil).map(u=>u.id+'|'+u.paidUntil));
  s.queue=s.queue.filter(q=>q.expires>now && (!q.subscription || current.has(q.subscription)));
  if(now-s.checked>=15*60000 || changed){s.checked=now;changed=true;}
  return changed || length!==s.queue.length;
}

export async function deliver(s:AlertState,token:string,chat:string,now=Date.now(),send=fetch){
  const q=s.queue.find(item=>item.next<=now && item.expires>now);
  if(!q)return false;
  try{
    const response=await send('https://api.telegram.org/bot'+token+'/sendMessage',{
      method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(10000),
      body:JSON.stringify({chat_id:chat,text:q.text,parse_mode:'HTML',link_preview_options:{is_disabled:true}}),
    });
    const result=await response.json() as {ok?:boolean;parameters?:{retry_after?:number}};
    if(response.ok && result.ok){
      s.queue=s.queue.filter(item=>item!==q);
      return true;
    }
    const retry=result.parameters?.retry_after;
    if(retry)for(const item of s.queue)item.next=Math.max(item.next,now+retry*1000);
    console.warn('[Telegram] Alert deferred',response.status);
  }catch{console.warn('[Telegram] Delivery unavailable');}
  q.next=Math.max(q.next,now+Math.min(1800,2**Math.min(11,++q.attempts))*1000);
  return true;
}
