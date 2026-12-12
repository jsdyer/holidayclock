import {applicable,calendarRows,compare,csv,options,service,years} from './breaks.mjs';
import {examples} from './breaks-config.mjs';

const $ = id => document.getElementById(id);
const node = (tag,text='') => Object.assign(document.createElement(tag),{textContent:text});
const read = service();
const dates = new Intl.DateTimeFormat('en-CA',{month:'short',day:'numeric',timeZone:'UTC'});
const months = new Intl.DateTimeFormat('en-CA',{month:'long',timeZone:'UTC'});
const stamp = iso => dates.format(new Date(iso));
const span = r => stamp(r.start)+(r.start===r.end?'':' – '+stamp(r.end));
const join = parts => parts.filter(Boolean).join(' · ');
const name = select => select.selectedOptions[0]?.textContent;
const active = select => select.value ? name(select) : '';
let revision=0, countries, current;
const sides = ['a','b'].map(id=>{
  const box=node('fieldset');
  box.append(node('legend',id.toUpperCase()+' · Calendar'));
  const place={id};
  for (const [key,title] of [['country','Country'],['region','Region or zone'],['group','School group']]) {
    const label=node('label',title),select=node('select');
    select.id=key+'-'+id;
    select.disabled=true;
    label.append(select);
    label.hidden=key!=='country';
    box.append(label);
    place[key]=select;
  }
  $('choices').append(box);
  return place;
});
function fill(control,list,value) {
  control.replaceChildren(...list.map(item => new Option(item.label,item.code)));
  control.parentElement.hidden=!list.length;
  control.disabled=!list.length;
  if(value && list.some(item=>item.code===value)) control.value=value;
}
function report(msg,failed=false) {
  $('notice').textContent=msg;
  $('retry').hidden=!failed;
}
function selected() {
  const request={mode:$('mode').value,year:Number($('year').value)};
  for (const p of sides) {
    request[p.id]=p.country.value;
    request[p.id+'r']=p.region.value;
    request[p.id+'g']=p.group.value;
  }
  return request;
}
function updateGroups(side,group) {
  const region=side.regions.find(r=>r.code===side.region.value);
  const list=applicable(side.groups,region);
  fill(side.group,list,group);
}
function rangeFor(mode, countryIsoCode) {
  return read('Statistics/'+mode+'Holidays',{countryIsoCode}).then(r=>r.data);
}
async function metadata(countryIsoCode,mode) {
  const [{data:subdivisions},{data:groups},stats] = await Promise.all([
    read('Subdivisions',{countryIsoCode}),
    mode==='School'?read('Groups',{countryIsoCode}):{data:[]},
    rangeFor(mode,countryIsoCode)
  ]);
  const regions=options(subdivisions);
  if (mode==='Public' && regions.length) regions.unshift({code:'',label:'National dates only',groups:[]});
  return {stats,regions,groups:options(groups)};
}
function clear() {
  $('answer').hidden=true;
  $('jump').hidden=true;
  $('load').disabled=true;
  current=null;
  revision++;
  return revision;
}
function error(err) {
  report(err.name==='TimeoutError'?'OpenHolidays took too long. Try again.':
    err instanceof TypeError?'Could not reach OpenHolidays. Check your connection and try again.':err.message,true);
}
async function prepare(request,run=false) {
  const token=clear();
  report('Checking regions and available years…');
  $('mode').value=request.mode==='Public'?'Public':'School';
  $('year').disabled=true;
  for (const side of sides) {
    side.country.disabled=true;
    side.region.disabled=true;
    side.group.disabled=true;
  }
  try {
    if (!countries?.length) countries=options((await read('Countries')).data);
    if(token!==revision) return;
    if(!countries.length) throw Error('No country list available.');
    const mode=$('mode').value;
    let missing=false;
    for (const p of sides) {
      fill(p.country,countries,request[p.id]);
      if(request[p.id]!==p.country.value) missing=true;
    }
    const details=await Promise.all(sides.map(p=>metadata(p.country.value, mode)));
    if(token!==revision) return;
    for (const [i,p] of sides.entries()) {
      Object.assign(p,details[i]);
      fill(p.region,p.regions,request[p.id+'r']);
      updateGroups(p,request[p.id+'g']);
      if ((request[p.id+'r'] && request[p.id+'r']!==p.region.value) ||
          (request[p.id+'g'] && request[p.id+'g']!==p.group.value)) missing=true;
    }
    const available=years(...details.map(d=>d.stats));
    $('year').replaceChildren(...available.map(y=>new Option(y,String(y))));
    if (!available.length) {
      const source=sides.filter(p=>!years(p.stats).length).map(p=>name(p.country));
      report(source.length ? 'No '+(mode==='School'?'school break':'public holiday')+' records for '+source.join(' or ')+'. Change calendar or country.':
        'These countries have no overlapping years. Choose a different pair.');
      return;
    }
    const preferred=Number(request.year)||new Date().getFullYear();
    $('year').disabled=false;
    $('year').value=String(available.includes(preferred)?preferred:available.find(y=>y<=preferred)??available.at(-1));
    $('load').disabled=false;
    if (missing || (request.year && !available.includes(preferred))) {
      report('A saved choice is unavailable. Check the regions and year, then compare.');
      return;
    }
    if (run) await load(Number(request.month));
    else report('Check the regions and year, then compare.');
  } catch(err) {
    if (token===revision) error(err);
  } finally {
    if (token===revision) for(const p of sides) p.country.disabled=!countries?.length;
  }
}
async function load(selectedMonth, reveal=false) {
  const token=clear();
  const query=selected(), {mode,year}=query;
  const places=sides.map(p=>({
    country:p.country.value,region:p.region.value,group:p.group.value,
    label:join([name(p.country),active(p.region),active(p.group)]),stats:p.stats,
    ancestors:p.regions.find(r=>r.code===p.region.value)?.ancestors
  }));
  report('Loading '+year+' dates…');
  try {
    const results=await Promise.all(places.map(async p=>{
      const res=await read(mode+'Holidays',{countryIsoCode:p.country,
        validFrom:year+'-01-01',validTo:year+'-12-31',subdivisionCode:p.region,groupCode:p.group});
      return {...p,rows:calendarRows(res.data,year,p,mode),url:res.url,checked:res.checked};
    }));
    if(token!==revision) return;
    current={results,query,analysis:compare(year,...results.map(r=>r.rows))};
    render(selectedMonth);
    if (reveal) $('summary').focus();
    const edge=results.filter(r=>[r.stats.oldestStartDate,r.stats.youngestStartDate]
      .some(date=>Number(date.slice(0,4))===year));
    report(edge.length ? 'Coverage may be partial. '+year+' is the first or last listed year for '+
      edge.map(r=>r.label).join(' and ')+'. Check the source dates below.':
      countries.length+' countries in the source directory. Calendars and years vary by country.');
  } catch(err) {
    if(token===revision) error(err);
  } finally {
    if(token===revision) $('load').disabled=false;
  }
}
function dayLabel(day) {
  return stamp(day.date)+' · '+(day.left.length?'A '+day.left.join(', '):'')+
    (day.left.length && day.right.length?' / ':'')+(day.right.length?'B '+day.right.join(', '):'');
}
function focusMonth(i) {
  const {query,analysis}=current;
  const hash=new URLSearchParams(Object.entries({...query,month:i+1}).filter(([,v])=>v)).toString();
  $('link').href='#'+hash;
  history.replaceState(null,'','#'+hash);
  const matching=analysis.days.filter(d=>d.month===i);
  const fullName=months.format(new Date(matching[0].date));
  const entries=matching.filter(d=>d.status!=='none');
  const count=entries.filter(d=>d.status==='both').length;
  const detail=$('detail');
  detail.replaceChildren(node('h3',fullName+' '+query.year+' · '+count+' shared'));
  if(query.mode==='Public') detail.append(node('p',matching.filter(d=>d.weekday && d.status==='none').length+
    ' weekdays without a listed full-day holiday in either place.'));
  if(!entries.length) detail.append(node('p','No full-day entries this month.'));
  if (matchMedia('(max-width:740px)').matches) {
    const back=node('button','Choose another month');
    back.onclick=()=>$('months').children[i].focus();
    detail.append(back);
  }
  for (const d of entries) {
    const line=node('p');
    line.className=d.status;
    line.append(node('strong',stamp(d.date)),node('span',dayLabel(d).split(' · ').slice(1).join(' · ')));
    detail.append(line);
  }
  for(const [index,btn] of [...$('months').children].entries()) btn.setAttribute('aria-pressed',String(index===i));
}
function records(results) {
  $('records').replaceChildren(...results.map((r,i)=>{
    const box=node('article'),link=node('a','Open source JSON');
    link.href=r.url;
    link.referrerPolicy='no-referrer';
    box.append(node('h3',(i?'B · ':'A · ')+r.label),node('p','Country holiday starts in the source span '+
      r.stats.oldestStartDate+' through '+r.stats.youngestStartDate+'.'), node('p','Retrieved '+r.checked.slice(0,16).replace('T',' ')+' UTC'),link);
    const list=node('ul');
    for (const event of r.rows) list.append(node('li',join([span(event),event.title,event.half?'Half day excluded':'',event.note])));
    box.append(list);
    return box;
  }));
}
function render(selectedMonth) {
  const {results,analysis:x,query}=current;
  const school=query.mode==='School';
  $('answer').hidden=false;
  $('jump').hidden=false;
  $('summary').textContent=query.year+' · '+(school?'Shared school breaks':'Shared public holidays');
  $('lead').textContent=x.longest?'Longest stretch together in these records — '+span(x.longest)+
    ' ('+x.longest.count+' '+(x.longest.count===1?'day':'days')+').':'No shared full-day entries in these calendars.';
  $('numbers').replaceChildren(...[[x.both,'Dates in both'],[x.a,'A only · '+results[0].label],
    [x.b,'B only · '+results[1].label],[school?x.sharedWeekdays:x.free,school?'Weekdays on break together':'Weekdays clear in both']].map(([n,title])=>{
    const box=node('div');
    box.append(node('strong',n),node('span',title));
    return box;
  }));
  $('months').replaceChildren();
  for(let i=0;i<12;i++) {
    const days=x.days.filter(d=>d.month===i);
    const label=months.format(new Date(days[0].date));
    const count=days.filter(d=>d.status==='both').length;
    const row=node('button'),bar=node('span');
    row.setAttribute('aria-label',label+' · '+count+' shared days');
    row.setAttribute('aria-controls','detail');
    bar.className='strip';
    for (const day of days) {
      const cell=node('i');
      cell.className=day.status;
      cell.title=day.status==='none'?stamp(day.date)+' · no listing':dayLabel(day);
      bar.append(cell);
    }
    row.append(node('b',label.slice(0,3)),bar,node('strong',count));
    row.onclick=()=>{
      focusMonth(i);
      if (matchMedia('(max-width:740px)').matches) $('detail').focus();
    };
    $('months').append(row);
  }
  $('caveat').textContent=(school?'Weekdays count Monday to Friday inside both sets of school breaks. Public holidays are separate.':
    'Clear weekdays count Monday to Friday with no listed full-day public holiday in either place. School breaks and local work rules are separate.')+
    ' Counts reflect the entries returned. Missing dates or partial years can change the result.';
  const hasMonth=Number.isInteger(selectedMonth) && selectedMonth>=1 && selectedMonth<=12;
  const first=x.longest ? Number(x.longest.start.slice(5,7))-1 : x.days.find(d=>d.status!=='none').month;
  focusMonth(hasMonth ? selectedMonth-1 : first);
  records(results);
}
$('export').onclick=()=>{
  const {results,analysis,query}=current;
  const content=csv(analysis.days,results.map(p=>p.label),query.mode,results.map(p=>p.url));
  const a=node('a');
  a.download='holidayclock-'+query.mode+'-'+query.year+'.csv';
  a.href=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
for(const p of sides) {
  p.country.onchange=()=>{
    const q=selected();
    q[p.id+'r']=q[p.id+'g']='';
    prepare(q);
  };
  p.region.onchange=()=>{updateGroups(p);dirty();};
  p.group.onchange=()=>dirty();
}
function dirty() {
  clear();
  $('load').disabled=$('year').disabled;
  report('Choices changed. Compare to see the new dates.');
}
$('year').onchange=dirty;
$('mode').onchange=()=>prepare({...selected(),ag:'',bg:''});
$('pair').onsubmit=e=>{e.preventDefault(); if (!$('load').disabled) load(null,true);};
$('jump').onclick=()=>$('summary').focus();
for(const example of examples) {
  const btn=node('button',example.title);
  btn.onclick=()=>prepare(example,true);
  $('examples').append(btn);
}
function start() {
  const params=Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
  prepare(params.a && params.b?params:examples[0],true);
}
$('retry').onclick=()=>prepare(countries?.length?selected():examples[0],true);
window.addEventListener('hashchange',start);
start();
