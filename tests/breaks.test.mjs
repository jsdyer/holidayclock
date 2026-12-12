import test from 'node:test';
import assert from 'node:assert/strict';
import {applicable,calendarRows,compare,csv,options,service,years} from '../web/breaks.mjs';

const row=(startDate,endDate,overrides={})=>({startDate,endDate,type:'School',name:[{language:'EN',text:'Midterm'}],
  nationwide:true,temporalScope:'FullDay',...overrides});
const calc=(rows,place={})=>calendarRows(rows,2024,place,'School');
test('intersect country years, flag zero coverage and invalid dates',()=>{
  const stats={oldestStartDate:'2019-12-24',youngestStartDate:'2026-02-28'};
  assert.deepEqual(years(stats,{...stats,oldestStartDate:'2025-03-30'}),[2026,2025]);
  assert.deepEqual(years(stats,{oldestStartDate:'0001-01-01',youngestStartDate:'0001-01-01'}),[]);
  assert.throws(()=>years({...stats,oldestStartDate:'2026-02-29'}));
});
test('regional responses only qualify for selected calendars; school groups never merge',()=>{
  const a=row('2024-03-02','2024-03-04',{nationwide:false,subdivisions:[{code:'AT-99'}]});
  const b=row('2024-04-01','2024-04-02',{nationwide:false,groups:[{code:'AT-99-A'}]});
  assert.throws(()=>calc([a,b]),/No full-day/);
  assert.equal(calc([a,b],{region:'AT-99'}).length,1);
  assert.equal(calc([a,b],{region:'AT-99',group:'AT-99-A'}).length,2);
  assert.throws(()=>calc([row('2024-01-01','2024-01-01',{type:'Public'})]));
  assert.throws(()=>calc([row('2024-12-03','2024-01-01')]));
});
test('nested regions keep source codes and expose only relevant groups',()=>{
  const n=t=>[{language:'ES',text:t}];
  const list=options([{code:'X',name:n('First'),children:[{code:'X-C',name:n('Another'),groups:[{code:'G1'}]}]}]);
  assert.equal(list[1].label,'First › Another');
  const groups=options([{code:'G1',name:n('1'),subdivisions:[{code:'X-A'}]},{code:'G2',name:n('2'),subdivisions:[{code:'Y'}]}]);
  assert.deepEqual(applicable(groups,list[1]).map(x=>x.code),['G1']);
});
test('overlap includes boundaries and leap day, clips ranges, ignores duplicates and half days',()=>{
  const a=calc([row('2023-12-18','2024-01-01'),row('2024-02-27','2024-03-01'),row('2024-02-29','2024-03-01'),
    row('2024-03-02','2024-03-02',{temporalScope:'HalfDay'})]);
  const b=calc([row('2024-02-28','2024-03-02'),row('2024-12-31','2025-01-05')]);
  const x=compare(2024,a,b);
  assert.equal(x.days.length,366);
  assert.deepEqual(x.longest,{start:'2024-02-28',end:'2024-03-01',count:3});
  assert.equal(x.both,3);
  assert.equal(x.a,2);
  assert.equal(x.b,2);
  assert.equal(x.sharedWeekdays,3);
  assert.equal(x.free,256);
  assert.deepEqual(x.days[59].left,['Midterm']);
});
test('exports retain both source links, a licence and safe cells',()=>{
  const days=[{date:'2024-01-01',left:['=5+3'],right:['"Example"']}];
  const result=csv(days,['A','B'],'School',['https://a/','https://b/']);
  assert.ok(result.includes("'=5+3"));
  assert.ok(result.includes('""Example""'));
  assert.ok(result.includes('odbl/1-0'));
  assert.ok(result.includes('https://a/'));
});
test('simple anonymous requests coalesce in memory without retaining failures',async()=>{
  const calls=[];
  const read=service(async (url,init)=>{
    calls.push({url,init});
    return calls.length===1?{ok:false,status:503}:{ok:true,json:async()=>[]};
  });
  await assert.rejects(()=>read('Countries'),/503/);
  const outcomes=await Promise.all([read('Countries'),read('Countries')]);
  assert.equal(calls.length,2);
  assert.equal(outcomes[0].url,'https://openholidaysapi.org/Countries?languageIsoCode=EN');
  assert.equal(calls[1].init.credentials,'omit');
  assert.equal(calls[1].init.referrerPolicy,'no-referrer');
  assert.throws(()=>read('https://other.example/Countries'));
});
test('a local holiday does not close a whole region and a child keeps its parent rules',()=>{
  const statewide=row('2024-06-04','2024-06-04',{nationwide:false,subdivisions:[{code:'DE-BY'}]});
  const local=row('2024-08-08','2024-08-08',{nationwide:false,subdivisions:[{code:'DE-BY-AU'}]});
  assert.equal(calc([statewide,local],{region:'DE-BY'}).length,1);
  assert.equal(calc([statewide,local],{region:'DE-BY-AU',ancestors:['DE-BY']}).length,2);
});
