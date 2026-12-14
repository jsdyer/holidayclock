import {vacationOptions,leaveCalendar} from './vacation.mjs';
import {validDate,countDays,extraDates} from './model.mjs';

const $=id=>document.getElementById(id);
const dateFormat=new Intl.DateTimeFormat('en-CA',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const display=iso=>dateFormat.format(new Date(iso+'T12:00:00Z'));
const range=o=>o.start===o.end?display(o.start):display(o.start)+' – '+display(o.end);
const plural=n=>n+' day'+(n===1?'':'s');
const keys=['a','b'];
let version=0;

function clear(message){
  version++;
  $('vacation-status').textContent=message;
  $('vacation-settings').textContent='';
  $('vacation-result').hidden=true;
  $('vacation-submit').disabled=false;
}
function showOptions(options,places,download,mapDates){
  const select=$('vacation-list');
  select.replaceChildren(...options.map((o,i)=>new Option(
    range(o)+' · '+plural(o.length)+' · A '+o.a.length+' / B '+o.b.length,i
  )));
  const show=()=>{
    const o=options[Number(select.value)];
    $('vacation-length').textContent=plural(o.length)+' together';
    $('vacation-dates').textContent=range(o);
    for(const key of keys){
      const dates=o[key],list=$('leave-'+key),button=$('leave-ics-'+key);
      list.textContent=dates.length?'Book '+plural(dates.length)+' · '+dates.map(display).join(', '):'No vacation days needed.';
      button.hidden=!dates.length;
      button.onclick=()=>download('holidayclock-leave-'+key+'-'+o.start+'.ics',
        leaveCalendar(o,key,places[key]),'text/calendar;charset=utf-8');
    }
    const holidays=$('vacation-holidays');
    holidays.replaceChildren();
    for(const day of o.holidays){
      const item=document.createElement('li');
      const reasons=keys.filter(k=>day[k].length).map(k=>k.toUpperCase()+' · '+day[k].join(', '));
      if(day.extra)reasons.push('extra closure for both');
      item.textContent=[display(day.date),...reasons].join(' — ');
      if(mapDates.has(day.date)){
        const map=document.createElement('a');
        map.href='./canadian-holiday-map.html?'+new URLSearchParams({year:day.date.slice(0,4),day:day.date});
        map.textContent='Compare across Canada →';
        item.append(' · ',map);
      }
      holidays.append(item);
    }
    $('holiday-reasons').hidden=!o.holidays.length;
  };
  select.onchange=show;
  show();
  $('vacation-result').hidden=false;
}

// Both people share the planner's weekend and closure rules. Their public
// holidays and leave budgets stay separate, unlike the shared-workday total.
export function setupVacation({calculate,label,selection,validateYear,download,maximumYear}){
  function sync(){
    const c=selection();
    for(const key of keys){
      $('vacation-name-'+key).textContent=key.toUpperCase()+' · '+label(c[key]);
    }
    const year=Number(c.year);
    $('vacation-range').options[0].textContent='Calendar year '+year;
    $('vacation-range').options[1].textContent='Calendar year '+(year+1);
    $('vacation-range').options[1].disabled=year>=maximumYear;
    if(year>=maximumYear&&$('vacation-range').value==='next')$('vacation-range').value='year';
    clear('Choose Find breaks to apply these settings.');
  }
  async function run(event){
    event?.preventDefault();
    clear('Finding shared breaks…');
    const token=version;
    $('vacation-submit').disabled=true;
    try{
      const c=selection(),mode=$('vacation-range').value;
      const planner=mode==='planner',year=c.year+Number(mode==='next');
      if(!planner)validateYear(year);
      const start=planner?validDate($('start').value):year+'-01-01';
      const end=planner?validDate($('end').value):year+'-12-31';
      countDays(start,end,[]);
      const first=Number(start.slice(0,4)),last=Number(end.slice(0,4));
      validateYear(first);validateYear(last);
      const settings={
        weekends:[...document.querySelectorAll('[name="weekend"]:checked')].map(n=>Number(n.value)),
        extra:extraDates($('extra').value),includeStart:!planner||$('include-start').checked,
        includeEnd:!planner||$('include-end').checked
      };
      const [budgetA,budgetB]=keys.map(k=>$('budget-'+k).valueAsNumber);
      const years=Array.from({length:last-first+1},(_,i)=>first+i);
      const mapDates=new Set();
      const [recordsA,recordsB]=await Promise.all(keys.map(async key=>{
        const sets=await Promise.all(years.map(y=>calculate(c[key],y,{observed:c.observed,allTypes:false})));
        for(const set of sets){
          if(set.capture?.kind==='bundled'&&c.observed){
            for(const entry of set.records)mapDates.add(entry.date);
          }
        }
        return sets.flatMap(s=>s.records);
      }));
      if(version!==token)return;
      const options=vacationOptions({start,end,recordsA,recordsB,settings,budgetA,budgetB});
      const weekends=settings.weekends.map(i=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][i]);
      const basis=[display(start)+' – '+display(end),
        'Weekends '+(weekends.join(', ')||'none'),
        settings.extra.length+' extra closure'+(settings.extra.length===1?'':'s')+' entered',
        ...([c.a,c.b].some(place=>place.country==='CA')?[c.observed?'Canadian observed dates':'Canadian nominal dates']:[])
      ];
      if(!settings.includeStart)basis.push('start excluded');
      if(!settings.includeEnd)basis.push('end excluded');
      $('vacation-settings').textContent=basis.join(' · ');
      if(!options.length){
        $('vacation-status').textContent='No shared time off fits. Add leave days or try a longer range.';
        return;
      }
      const tied=options.filter(o=>o.length===options[0].length).length;
      $('vacation-status').textContent=tied===1?'One longest break.':tied+' options tie for the longest break.';
      showOptions(options,{a:label(c.a),b:label(c.b)},download,mapDates);
    }catch(error){
      if(version===token)$('vacation-status').textContent=error.message;
    }finally{
      if(version===token)$('vacation-submit').disabled=false;
    }
  }
  for(const id of ['vacation-form','planner-form','compare-form']){
    $(id).addEventListener('input',sync);
  }
  // Country changes repopulate the corresponding region during change.
  for(const key of keys)$('country-'+key).addEventListener('change',sync);
  $('vacation-form').addEventListener('submit',run);
  sync();
  return {run,sync};
}
