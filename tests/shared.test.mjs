import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {regionalCalendar,sharedDays} from '../web/shared.mjs';
import {csv,compare,ics} from '../web/model.mjs';

const uk = JSON.parse(readFileSync(new URL('../web/data/uk.json',import.meta.url)));
const year = uk.years[0];
const holidays = (region,settings={},data=uk) => regionalCalendar({country:'GB',region},year,settings,data);

test('official divisions replace public dates, retain substitute notes and credit in all exports',()=>{
  for(const [region,division] of Object.entries({ENG:'england-and-wales',WLS:'england-and-wales',SCT:'scotland',NIR:'northern-ireland'})){
    const expected = uk.divisions[division].filter(event=>event.date.startsWith(year+'-'));
    const result = holidays(region);
    assert.deepEqual(result.map(r=>[r.name,r.date,r.note]),expected.map(r=>[r.title,r.date,r.notes]));
    assert.deepEqual(holidays(region,{allTypes:true}).filter(r=>r.type==='public'),result);
    assert.match(csv(compare([],result),['A','B']),/Open Government Licence/);
    assert.match(ics(result,region).replaceAll('\r\n ',''),/Open Government Licence/);
    assert.equal(result.every(r=>r.source==='GOV.UK bank holidays'),true);
  }
});
test('outside covered years, missing data and national GB rules remain clearly attributed to local source',()=>{
  for(const rows of [holidays(''),holidays('SCT',{},null),holidays('NIR',{},{...uk,years:[]})]){
    assert.ok(rows.length && rows.every(r=>r.source.startsWith('date-holidays')));
  }
});
test('one-off Scotland bank holiday and substitute, excluding Saturday nominal date',()=>{
  const example = {...uk,years:[2026],divisions:{scotland:[
    {date:'2026-06-15',title:'World Cup bank holiday',notes:''},
    {date:'2026-12-28',title:'Boxing Day',notes:'Substitute day'}
  ]}};
  const dates = regionalCalendar({country:'GB',region:'SCT'},2026,{},example);
  assert.deepEqual(dates.map(r=>r.date),['2026-06-15','2026-12-28']);
  assert.equal(dates[1].substitute,true);
  assert.equal(sharedDays('2026-06-01','2026-06-30',[],dates).both,21);
});
test('same dates once, optional observances excluded, weekends, custom closures and endpoint rules',()=>{
  const holiday = day => ({date:'2026-06-0'+day,type:'public',name:'Holiday'});
  const a = [holiday(1),holiday(1),holiday(2),{...holiday(5),type:'optional'}];
  const b = [holiday(1),holiday(3),holiday(6)];
  const range = ['2026-06-01','2026-06-07',a,b];
  const result = sharedDays(...range,{extra:['2026-06-04']});
  assert.deepEqual(result.dates.map(d=>d.status),['neither','b','a','neither','both','neither','neither']);
  assert.deepEqual([result.both,result.a,result.b,result.neither],[1,1,1,4]);
  assert.equal(sharedDays(...range,{weekends:[5,6],includeStart:false,includeEnd:false}).both,1);
});
