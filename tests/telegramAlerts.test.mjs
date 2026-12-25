import {test} from 'node:test';
import assert from 'node:assert/strict';
import {collect, registration, receipt, deliver} from '../server/telegramAlerts.ts';

const day=86400000;
const now=Date.parse('2026-12-31T16:59:59Z');
const iso=ms=>new Date(ms).toISOString();
const member=()=>({id:'one',name:'A <B> & C',email:'demo@example.test',role:'user',paid:true,paidUntil:iso(now+3*day)});
const store=()=>({users:[member()],payments:[],intents:[]});

test('registration, purchase and renewal include escaped user fields and approved USD only',()=>{
  const db=store(), user=db.users[0];
  registration(db,user,now);
  db.intents.push({status:'approved',approvedAt:iso(now),paidAmount:4.05,expectedAmount:4.5},
    {status:'waiting',createdAt:iso(now),expectedAmount:1000});
  db.payments.push({status:'approved',approvedAt:iso(now),amount:'$3.00'});
  const order={method:'Bakong KHQR',plan:'Standard',ref:'TF123456',promo:'SAVE10',amount:4.05,days:30,until:iso(now+30*day)};
  receipt(db,user,order,now);
  receipt(db,user,{...order,previous:iso(now+5*day),until:iso(now+35*day)},now);
  const [signup,sale,renewal]=db.telegramAlerts.queue;
  assert.match(signup.text,/A &lt;B&gt; &amp; C/);
  assert.match(sale.text,/ការទិញកញ្ចប់/);
  assert.match(sale.text,/SAVE10/);
  assert.match(sale.text,/\$7\.05/);
  assert.match(renewal.text,/ការបន្តកញ្ចប់/);
  assert.match(renewal.text,/35 ថ្ងៃ/);
});

test('midnight in Cambodia closes the prior day and month once, even after restart',()=>{
  const db=store();
  db.users=[];
  for(const [ms,paidAmount] of [[now-day,3],[now,4],[now+1000,9]]){
    db.intents.push({status:'approved',approvedAt:iso(ms),paidAmount});
  }
  collect(db,now);
  collect(db,now+1000);
  const restarted=structuredClone(db);
  collect(restarted,now+30000);
  const queue=restarted.telegramAlerts.queue;
  assert.equal(queue.length,1);
  assert.match(queue[0].text,/31\/12\/2026/);
  assert.match(queue[0].text,/\$4\.00/);
  assert.match(queue[0].text,/\$7\.00/);
});

test('three-day warning and expiry are deduplicated and stale warnings disappear after renewal',()=>{
  const db=store();
  collect(db,now-1000);
  assert.equal(db.telegramAlerts.queue.length,0);
  collect(db,now);
  collect(db,now);
  assert.equal(db.telegramAlerts.queue.filter(q=>q.stage==='soon').length,1);
  db.users[0].paidUntil=iso(now+33*day);
  collect(db,now+1);
  assert.equal(db.telegramAlerts.queue.length,0);
  collect(db,now+33*day);
  collect(db,now+33*day+3000);
  assert.equal(db.telegramAlerts.queue.filter(q=>q.stage==='expired').length,1);
});

test('retry without sending to a real Telegram group',async()=>{
  const db=store();
  registration(db,db.users[0],now);
  const state=db.telegramAlerts;
  await deliver(state,'fake','-123',now,async()=>Response.json({ok:false,parameters:{retry_after:30}},{status:429}));
  assert.equal(state.queue[0].next,now+30000);
  let body;
  await deliver(state,'fake','-123',now+30000,async(_,init)=>{
    body=JSON.parse(init.body);return Response.json({ok:true});
  });
  assert.equal(body.chat_id,'-123');
  assert.equal(body.parse_mode,'HTML');
  assert.equal(state.queue.length,0);
});
