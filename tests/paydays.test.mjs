import test from 'node:test';
import assert from 'node:assert/strict';
import {paydays} from '../web/paydays.mjs';
test('one alternate Friday gives January and July 2026',()=>{
  const rows=paydays('2026-01-02',2026,'scheduled');
  const counts=Array(12).fill(0);
  for(const r of rows) counts[Number(r.paid.slice(5,7))-1]++;
  assert.equal(rows.length,26); assert.deepEqual(counts.flatMap((n,i)=>n===3?[i+1]:[]),[1,7]);
  assert.deepEqual(rows,paydays('2029-10-19',2026,'scheduled'));
});
test('applies observed closures across years and preserves nominal dates',()=>{
  const before=paydays('2027-01-01',2026,'previous',['2027-01-01']);
  assert.deepEqual(before.at(-1),{scheduled:'2027-01-01',paid:'2026-12-31'});
  const after=paydays('2022-12-31',2023,'following',['2023-01-02']);
  assert.deepEqual(after[0],{scheduled:'2022-12-31',paid:'2023-01-03'});
});
test('rejects invalid calendar dates',()=>{assert.throws(()=>paydays('2026-02-29',2026,'scheduled'));});
