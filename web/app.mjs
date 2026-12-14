import {countries,regions,compare,validDate,addDays,localDay,plannerWindow,extraDates,countDays,csv,ics} from './model.mjs';
import {divisionFor,regionalCalendar,sharedDays} from './shared.mjs';
import {showShared,renderShared} from './shared-ui.mjs';
import {setupVacation} from './vacation-ui.mjs';
import {canadianStore} from './service.mjs';
const $=id=>document.getElementById(id),el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
let vacation,config,getCanada,uk,current=null,request=0,plannerRequest=0;
const dateFormat=new Intl.DateTimeFormat('en-CA',{month:'short',day:'numeric',timeZone:'UTC'}),weekday=new Intl.DateTimeFormat('en-CA',{weekday:'long',timeZone:'UTC'});
function textStatus(id,message,error=false){$(id).textContent=message;$(id).classList.toggle('error',error);}
function option(select,value,label){const n=el('option',label);n.value=value;select.append(n);}
function fillRegions(side,wanted=''){const select=$('region-'+side),country=$('country-'+side).value,choices=regions(country);select.replaceChildren();if(country!=='CA')option(select,'','Country-wide rules');for(const [code,name]of Object.entries(choices))option(select,code,country==='GB'&&code==='SCT'?'Scotland · Glasgow, Edinburgh':name);select.value=Object.hasOwn(choices,wanted)?wanted:country==='CA'?'FED':'';select.disabled=!Object.keys(choices).length;}
function setPlace(side,place){$('country-'+side).value=place.country;fillRegions(side,place.region);}
function place(side){return{country:$('country-'+side).value,region:$('region-'+side).value};}
function label(p){return p.region?`${regions(p.country)[p.region]} · ${countries[p.country]}`:countries[p.country];}
function selection(){return{a:place('a'),b:place('b'),year:Number($('year').value),observed:$('observed').checked,allTypes:$('all-types').checked};}
function validateYear(year){if(!Number.isInteger(year)||year<config.minimumYear||year>config.maximumYear)throw Error(`Choose a year from ${config.minimumYear} to ${config.maximumYear}.`);}
async function calculate(p,year,settings){validateYear(year);const capture=p.country==='CA'?await getCanada(year):null;return{records:regionalCalendar(p,year,{...settings,canadian:capture?.rows||[]},uk),capture};}
function sourceSummary(c) {
  const parts = [];
  if(c.captures.length) {
    const oldest = c.captures.map(x=>x.capturedAt).sort()[0];
    parts.push(`Canada Holidays · captured ${oldest.slice(0,10)}`);
  }
  const calendars = [c.a,c.b];
  const official = place => divisionFor(place) && uk?.years.includes(c.year);
  if (calendars.some(official)) parts.push(`GOV.UK bank holidays · captured ${uk.retrievedAt.slice(0,10)}`);
  if (calendars.some(p => divisionFor(p) && !official(p))) parts.push('No GOV.UK capture for this year. UK dates use local rules and can miss one-off holidays.');
  if (calendars.some(p => p.country !== 'CA' && (!official(p) || c.allTypes))) parts.push(`Local date-holidays ${config.sources.libraryVersion} rules · reviewed ${config.sources.reviewedAt}`);
  return parts.join(' / ');
}
async function runCompare(event){event?.preventDefault();vacation?.sync();const token=++request,settings=selection(),key=JSON.stringify(settings);textStatus('status','Preparing the selected calendars…');$('compare-button').disabled=true;
 try{validateYear(settings.year);const [a,b]=await Promise.all([calculate(settings.a,settings.year,settings),calculate(settings.b,settings.year,settings)]);if(token!==request)return;if(key!==JSON.stringify(selection())){textStatus('status','The selection changed while calendars were loading. Compare again to use it.');return;}
  current={...settings,recordsA:a.records,recordsB:b.records,rows:compare(a.records,b.records),capturedAt:new Date().toISOString(),captures:[a.capture,b.capture].filter(Boolean)};plannerRequest++;$('planner-button').disabled=false;$('planner-result').hidden=true;textStatus('planner-status','Use one calendar or both together. Ranges can cross years.');render();textStatus('status',`${settings.year} comparison ready. ${settings.observed?'Canadian observed dates':'Canadian nominal dates'} selected.`);return true;
 }catch(e){if(token===request)textStatus('status',`${e.message} ${current?'Your previous comparison is unchanged.':'No comparison has loaded yet.'}`,true);}finally{if(token===request)$('compare-button').disabled=false;}}
function safeLink(raw){try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}}
function explainComparison(c){
  const shared=c.rows.filter(r=>r.a.length && r.b.length);
  const names=rows=>[...new Set(rows.map(r=>r.name))].sort().join(' / ');
  const different=shared.find(r=>names(r.a)!==names(r.b));
  const unique=side=>c.rows.filter(r=>r[side].length && !(side==='a'?r.b:r.a).length).length;
  const count=n=>n+(n===1?' date':' dates');
  const parts=[`${count(unique('a'))} only in A · ${shared.length} shared · ${count(unique('b'))} only in B.`];
  if(different) parts.push(`${dateFormat.format(new Date(different.date+'T12:00:00Z'))} counts in both calendars as ${names(different.a)} in A and ${names(different.b)} in B.`);
  $('overlap').textContent=parts.join(' ');
  $('ns-scope').hidden=!(c.year===2026 && [c.a,c.b].some(p=>p.country==='CA' && p.region==='NS'));
}
function missingEntry(c,side,date){
  const p=c[side];
  if(c.year===2026 && p.country==='CA' && p.region==='NS'){
    if(date==='2026-11-11')return 'Separate Remembrance Day Act. Outside this count.';
    if(date==='2026-10-12')return 'Thanksgiving is a retail closing day. Outside this count.';
  }
  return 'No listed holiday';
}
function render(){const c=current;$('results').hidden=false;$('capture-label').textContent=`${c.year} / Calendar comparison`;$('source-status').textContent=sourceSummary(c);for(const side of['a','b']){const name=label(c[side]);$('label-'+side).textContent=`dates · ${name}`;$('table-'+side).textContent=side.toUpperCase()+' / '+name;$('count-'+side).textContent=new Set((side==='a'?c.recordsA:c.recordsB).map(r=>r.date)).size;$('planner-side').options[side==='a'?0:1].textContent=name;}$('count-shared').textContent=c.rows.filter(r=>r.a.length&&r.b.length).length;$('count-different').textContent=c.rows.filter(r=>!r.a.length||!r.b.length).length;explainComparison(c);renderRows();renderShared(c,label);}
function renderRows(){if(!current)return;const query=$('filter').value.trim().toLowerCase(),diff=$('differences').checked,rows=current.rows.filter(r=>(!diff||!r.a.length||!r.b.length)&&(!query||[r.date,...r.a.map(x=>x.name),...r.b.map(x=>x.name)].join(' ').toLowerCase().includes(query)));$('rows').replaceChildren();$('result-count').textContent=`${rows.length} of ${current.rows.length} distinct dates shown`;
 for(const row of rows){const line=el('article',undefined,'holiday-row'),date=el('div');date.append(el('time',dateFormat.format(new Date(row.date+'T12:00:00Z')),'date-number'),el('span',weekday.format(new Date(row.date+'T12:00:00Z')),'weekday'));date.firstChild.dateTime=row.date;line.append(date);
  for(const side of['a','b']){const cell=el('div');cell.append(el('span',`${side.toUpperCase()} / ${regions(current[side].country)[current[side].region]||countries[current[side].country]}`,'mobile-label'));if(!row[side].length)cell.append(el('p',missingEntry(current,side,row.date),'empty'));for(const r of row[side]){const item=el('div',undefined,'holiday-item'),name=el('p',undefined,'holiday-name'),href=safeLink(r.sourceUrl);if(href){const a=el('a',r.name);a.href=href;a.target='_blank';a.rel='noopener noreferrer';name.append(a);}else name.textContent=r.name;item.append(name);const meta=[r.type!=='public'?r.type:'',r.substitute?`Observed${r.nominalDate&&r.nominalDate!==r.date?' · nominal '+r.nominalDate:''}`:'',r.note].filter(Boolean).join(' · ');if(meta)item.append(el('p',meta,'holiday-meta'));cell.append(item);}line.append(cell);}$('rows').append(line);
 }if(!rows.length)$('rows').append(el('p','No dates match these filters. Clear the search or show all dates.','empty-results'));}
function download(name,text,type){const url=URL.createObjectURL(new Blob([text],{type})),a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function exportFile(kind){if(!current)return;const c=current,stem=`holidayclock-${c.year}`;if(kind==='csv')download(stem+'.csv',csv(c.rows,[label(c.a),label(c.b)]),'text/csv;charset=utf-8');else if(kind==='json')download(stem+'.json',JSON.stringify({schema:'coolcode.holidayclock.v1',generatedAt:c.capturedAt,year:c.year,observedCanada:c.observed,includeOtherTypes:c.allTypes,source:sourceSummary(c),attribution:{internationalRules:'date-holidays 3.39.2 by commenthol and contributors; CC BY-SA 4.0 data',license:'https://creativecommons.org/licenses/by-sa/4.0/',source:'https://github.com/commenthol/date-holidays'},calendars:[{...c.a,label:label(c.a),holidays:c.recordsA},{...c.b,label:label(c.b),holidays:c.recordsB}]},null,2),'application/json');else{const side=kind==='ics-a'?'a':'b';download(`${stem}-${c[side].country}-${c[side].region||'national'}.ics`,ics(side==='a'?c.recordsA:c.recordsB,label(c[side]),c.capturedAt),'text/calendar;charset=utf-8');}}
async function runPlanner(event){event?.preventDefault();vacation?.sync();if(!current){textStatus('planner-status','Compare calendars first.',true);return;}const token=++plannerRequest,c=current,side=$('planner-side').value,start=$('start').value,end=$('end').value,weekends=[...document.querySelectorAll('[name="weekend"]:checked')].map(n=>Number(n.value));$('planner-button').disabled=true;textStatus('planner-status','Preparing the calendar coverage for this range…');
 try{validDate(start);validDate(end);countDays(start,end,[]);const first=Number(start.slice(0,4)),last=Number(end.slice(0,4)),extra=extraDates($('extra').value),settings={weekends,extra,includeStart:$('include-start').checked,includeEnd:$('include-end').checked};validateYear(first);validateYear(last);const years=Array.from({length:last-first+1},(_,i)=>first+i),sides=side==='both'?['a','b']:[side];
 const rows = await Promise.all(sides.map(async key => {
   const sets = await Promise.all(years.map(y=>calculate(c[key],y,{observed:c.observed,allTypes:false})));
   return sets.flatMap(s=>s.records).filter(r=>r.type==='public');
 }));
 if(token!==plannerRequest||c!==current)return;
 const records = rows.flatMap((list,i)=>list.map(r=>({
   ...r, name: side==='both' ? `${label(c[sides[i]])} — ${r.name}` : r.name
 })));
 const r = countDays(start,end,records,settings);
 $('planner-result').hidden=false;
 $('working-count').textContent=r.working;
 $('planner-shared').hidden = side !== 'both';
 if (side === 'both') {
   const shared = sharedDays(start,end,rows[0],rows[1],settings);
   const firstOpen = shared.dates.find(d=>d.status==='both');
   $('planner-shared').textContent = [
     firstOpen ? `First shared working date is ${firstOpen.date}.` : 'No common working date in this range.',
     `${shared.a} working only in ${label(c.a)} · ${shared.b} working only in ${label(c.b)} · ${shared.neither} off in both.`
   ].join(' ');
 }
 const basis = sides.map(key=>label(c[key])).join(' and ');
 const canada = sides.some(key=>c[key].country==='CA') ? (c.observed?' · Canadian observed dates':' · Canadian nominal dates') : '';
 const ukYears = sides.some(key=>divisionFor(c[key])) ? years.map(y=>y+(uk?.years.includes(y)?' GOV.UK':' UK local rules')).join(', ') : '';
 $('count-breakdown').textContent=`${r.total} included dates = ${r.working} working + ${r.weekend} weekend + ${r.holiday} holiday / extra closure.`;
 $('planner-basis').textContent=`${basis} · ${start} to ${end} · public holidays only${canada}${ukYears?' · '+ukYears:''}. ${extra.filter(d=>d<start||d>end).length} extra dates fall outside this range.`;
 $('day-list').replaceChildren();
 const names=new Map();
 for(const record of records) {
   if (!names.has(record.date)) names.set(record.date,[]);
   names.get(record.date).push(record.name);
 }
 for(const d of r.dates){
   const row=el('div',undefined,d.type);
   const why=[...(names.get(d.date)||[])];
   if(extra.includes(d.date)) why.push('extra closure');
   if(d.type!=='holiday') why.unshift(d.type);
   row.append(el('span',d.date),el('span',why.join(' · ')));
   $('day-list').append(row);
 }
 textStatus('planner-status',`Count ready using calendar coverage for ${years.join(', ')}.`);
 }catch(e){if(token===plannerRequest)textStatus('planner-status',e.message,true);}finally{if(token===plannerRequest)$('planner-button').disabled=false;}}
async function openWorkedWeek(side) {
  setPlace('a', {country: 'CA', region: 'BC'});
  setPlace('b', {country: 'CA', region: 'NS'});
  $('year').value = '2026';
  $('observed').checked = true;
  $('all-types').checked = false;
  $('start').value = '2026-09-28';
  $('end').value = '2026-10-02';
  $('include-start').checked = $('include-end').checked = true;
  $('planner-side').value = side;
  $('extra').value = '';
  for (const box of document.querySelectorAll('[name="weekend"]')) box.checked = ['0', '6'].includes(box.value);
  if (await runCompare()) {
    await runPlanner();
    if (!$('planner-result').hidden) {
      $('planner-result').focus({preventScroll: true});
      $('planner-result').scrollIntoView({block: 'start'});
      return;
    }
  }
  $('planner').scrollIntoView();
}

async function init(){try{const [configuration,seed,bankHolidays]=await Promise.all([fetch('./config.json').then(r=>{if(!r.ok)throw Error('Configuration could not load.');return r.json();}),fetch('./data/canada.json').then(r=>{if(!r.ok)throw Error('Bundled calendars could not load.');return r.json();}),fetch('./data/uk.json').then(r=>r.ok?r.json():null).catch(()=>null)]);
 uk=bankHolidays?.schema==='coolcode.holidays.uk.v1' ? bankHolidays : null;
 config=configuration;getCanada=canadianStore(seed,config.sources.canadaBase);$('country-count').textContent=Object.keys(countries).length;
 for(const side of['a','b']){for(const [code,name]of Object.entries(countries).sort((a,b)=>a[1].localeCompare(b[1])))option($('country-'+side),code,name);setPlace(side,side==='a'?config.defaultA:config.defaultB);$('country-'+side).addEventListener('change',()=>fillRegions(side));}
 const now=localDay(),year=Math.max(config.minimumYear,Math.min(config.maximumYear,Number(now.slice(0,4))));$('year').value=year;$('year').min=config.minimumYear;$('year').max=config.maximumYear;$('start').value=Number(now.slice(0,4))===year?now:`${year}-01-01`;$('end').value=[addDays($('start').value,document.body.dataset.useCase==='bc-business-days'?30:29),`${config.maximumYear}-12-31`].sort()[0];for(const id of['start','end']){$(id).min=`${config.minimumYear}-01-01`;$(id).max=`${config.maximumYear}-12-31`;}
 for(const [i,name]of['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].entries()){const label=el('label'),input=el('input');input.type='checkbox';input.name='weekend';input.value=i;input.checked=config.weekendDays.includes(i);label.append(input,document.createTextNode(name));$('weekend-options').append(label);}for(const p of config.presets){const b=el('button',p.label);b.type='button';b.addEventListener('click',()=>{setPlace('a',p.a);setPlace('b',p.b);runCompare();});$('presets').append(b);}
 $('version').textContent=`Local date-holidays ${config.sources.libraryVersion} · rules reviewed ${config.sources.reviewedAt}. Canadian bundled years: ${Object.keys(seed.years).join(', ')}; captured ${seed.retrievedAt.slice(0,10)}. Canadian cache refreshes monthly; other years load on request. No registration or API key required.`;
 $('compare-form').addEventListener('submit',runCompare);$('planner-form').addEventListener('submit',runPlanner);$('planner-form').addEventListener('input',()=>{plannerRequest++;$('planner-button').disabled=false;$('planner-result').hidden=true;textStatus('planner-status','Planner settings changed. Count again to apply them.');});$('filter').addEventListener('input',renderRows);$('differences').addEventListener('change',renderRows);for(const id of['csv','json','ics-a','ics-b'])$(id).addEventListener('click',()=>exportFile(id));if (document.body.dataset.useCase === 'bc-business-days') {
   setPlace('a',{country:'CA',region:'BC'});
   $('planner-side').value='a';
   $('include-start').checked=false;
   $('include-end').checked=true;
 }
 for(const button of document.querySelectorAll('[data-window]')) {
   button.disabled=false;
   button.addEventListener('click',()=>{
     const [first,last]=plannerWindow(localDay(),button.dataset.window);
     if(first<$('start').min||last>$('end').max){
       textStatus('planner-status','This range is outside the supported calendar years.',true);
       return;
     }
     $('start').value=first;
     $('end').value=last;
     $('include-start').checked=$('include-end').checked=true;
     $('planner-result').hidden=true;
     runPlanner();
   });
 }
 $('version').textContent += uk ? ` GOV.UK bank holidays cover ${uk.years[0]}–${uk.years.at(-1)}, captured ${uk.retrievedAt.slice(0,10)}. Both captures refresh monthly.` : ' GOV.UK capture unavailable. UK calendars use local rules.';
 $('working-toggle').addEventListener('click',()=>showShared(true));
 $('holiday-toggle').addEventListener('click',()=>showShared(false));
 $('plan-month').addEventListener('click',async event=>{
   const {start,end} = event.currentTarget.dataset;
   $('start').value = start;
   $('end').value = end;
   $('include-start').checked = $('include-end').checked = true;
   $('planner-side').value = 'both';
   await runPlanner();
   $('planner').scrollIntoView();
 });
 async function scotland() {
   setPlace('a',{country:'CA',region:'BC'});
   setPlace('b',{country:'GB',region:'SCT'});
   $('observed').checked = true;
   $('all-types').checked = false;
   $('filter').value = '';
   $('differences').checked = false;
   if (await runCompare()) {
     showShared(true);
     $('results').scrollIntoView();
   }
 }
 for (const link of document.querySelectorAll('[data-scotland]')) {
   link.addEventListener('click',event=>{
     event.preventDefault();
     scotland();
   });
 }
 vacation=setupVacation({calculate,label,selection,validateYear,download,maximumYear:config.maximumYear});
 for(const link of document.querySelectorAll('[data-vacation]')){
   link.addEventListener('click',()=>vacation.run());
 }
 if (location.hash === '#vancouver-scotland') await scotland();
 else if (await runCompare()) await runPlanner();
 if(location.hash==='#vacation'){
   await vacation.run();
   $('vacation').scrollIntoView();
 }
 for (const button of document.querySelectorAll('[data-example-side]')) {
   button.addEventListener('click', () => openWorkedWeek(button.dataset.exampleSide));
   button.disabled = false;
 }
 }catch(e){textStatus('status',`${e.message} Reload the page to try again.`,true);}}
init();
