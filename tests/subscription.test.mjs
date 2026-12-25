import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DAY, active, expiresAfter, remaining} from '../src/lib/subscription.ts';

const start = Date.UTC(2026, 0, 31, 12);
const free = { role:'user', paid:false, planTier:'free' };
const end = start + 30 * DAY;
const paid = {role:'user', paid:true, planTier:'standard', paidUntil:new Date(end).toISOString()};

test('one monthly term is exactly 30 days, including across February', () => {
  assert.equal(expiresAfter(free,'standard',30,start), paid.paidUntil);
  assert.deepEqual(remaining(end-start), ['30','00','00','00']);
  assert.deepEqual(remaining(DAY-1000), ['00','23','59','59']);
  assert.deepEqual(remaining(1), ['00','00','00','01']);
  assert.deepEqual(remaining(-1), ['00','00','00','00']);
});

test('only a current subscription or an admin can use paid tools', () => {
  assert.ok(active(paid,end-1));
  assert.equal(active(paid,end),false);
  assert.equal(active(paid,end+1),false);
  assert.equal(active({...paid,paid:false},start),false);
  assert.equal(active({...paid,paidUntil:null},start),false);
  assert.equal(active({...paid,paidUntil:'invalid'},start),false);
  assert.equal(active(null,start),false);
  assert.ok(active({...free,role:'admin'},end));
});

test('renewals preserve unexpired days on the same plan only', () => {
  assert.equal(Date.parse(expiresAfter(paid,'standard',30,start+DAY)),end+30*DAY);
  assert.equal(Date.parse(expiresAfter(paid,'standard',30,end+DAY)),end+31*DAY);
  assert.equal(Date.parse(expiresAfter(paid,'advance',30,start+DAY)),start+31*DAY);
});
