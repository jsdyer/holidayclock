import test from 'node:test';
import assert from 'node:assert/strict';
import {addDays} from '../web/model.mjs';
import {vacationOptions,leaveCalendar} from '../web/vacation.mjs';

const holiday=(date,name)=>({date,name,type:'public'});
const example={
  start:'2027-02-01',end:'2027-02-28',budgetA:4,budgetB:4,
  recordsA:[holiday('2027-02-15','Family Day')],
  recordsB:[holiday('2027-02-15','Heritage Day')]
};

test('nine days together cost four days each, with two local holiday names',()=>{
  const [best]=vacationOptions(example);
  assert.equal(best.start,'2027-02-13');
  assert.equal(best.end,'2027-02-21');
  assert.equal(best.length,9);
  assert.deepEqual(best.a,['2027-02-16','2027-02-17','2027-02-18','2027-02-19']);
  assert.deepEqual(best.a,best.b);
  assert.deepEqual(best.holidays[0].a,['Family Day']);
  assert.deepEqual(best.holidays[0].b,['Heritage Day']);
  const file=leaveCalendar(best,'a','British Columbia','2026-12-13T10:00:00Z');
  assert.equal(file.match(/BEGIN:VEVENT/g).length,4);
  assert.match(file,/DTSTART;VALUE=DATE:20270216/);
  assert.doesNotMatch(file,/DTSTART;VALUE=DATE:20270215/);
});
test('separate budgets, skipped endpoints and closure overlap each count once',()=>{
  const args={...example,start:'2027-02-12',end:'2027-02-17',recordsB:[],
    settings:{extra:['2027-02-13','2027-02-16'],includeStart:false,includeEnd:false},budgetA:0,budgetB:1};
  const [best]=vacationOptions(args);
  assert.equal(best.length,4);
  assert.deepEqual(best.a,[]);
  assert.deepEqual(best.b,['2027-02-15']);
  assert.equal(vacationOptions({...args,budgetB:0})[0].length,2);
  assert.throws(()=>vacationOptions({...args,budgetB:-1}),/whole days/);
  assert.throws(()=>vacationOptions({...args,budgetB:1.1}),/whole days/);
});
test('custom weekends work over New Year and nonpublic events stay excluded',()=>{
  const args={...example,start:'2026-12-31',end:'2027-01-02',
    settings:{weekends:[4,5]},budgetA:0,budgetB:0,
    recordsA:[{date:'2027-01-02',type:'optional'}]};
  assert.equal(vacationOptions(args)[0].end,'2027-01-01');
  assert.deepEqual(vacationOptions({...args,settings:{weekends:[]}}),[]);
});
test('all maximal intervals match exhaustive search for asymmetric budgets',()=>{
  for(let budgetA=0;budgetA<=4;budgetA++)for(let budgetB=0;budgetB<=5;budgetB++){
    const start='2027-01-01',end='2027-01-12';
    const dates=Array.from({length:12},(_,i)=>addDays(start,i));
    const offA=[0,1,6,7,11],offB=[1,3,4,6,9];
    const result=vacationOptions({start,end,budgetA,budgetB,settings:{weekends:[]},
      recordsA:offA.map(i=>holiday(dates[i],'A')),recordsB:offB.map(i=>holiday(dates[i],'B'))});
    const fits=[];
    for(let l=0;l<12;l++)for(let r=l;r<12;r++){
      const len=r-l+1;
      const leave=off=>len-off.filter(i=>i>=l&&i<=r).length;
      if(leave(offA)<=budgetA&&leave(offB)<=budgetB)fits.push({l,r,len,cost:leave(offA)+leave(offB)});
    }
    const full=fits.filter(x=>!fits.some(y=>x!==y&&y.l<=x.l&&y.r>=x.r));
    full.sort((a,b)=>b.len-a.len||a.cost-b.cost||a.l-b.l);
    assert.deepEqual(result.map(o=>[o.start,o.end,o.cost]),full.map(o=>[dates[o.l],dates[o.r],o.cost]));
  }
});
