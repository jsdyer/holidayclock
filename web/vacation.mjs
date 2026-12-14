import {sharedDays} from './shared.mjs';
import {ics} from './model.mjs';

// For each right endpoint the earliest affordable start gives its longest
// possible break. Keep only ranges which cannot grow in either direction.
export function vacationOptions({start,end,recordsA,recordsB,settings={},budgetA,budgetB}){
  if(![budgetA,budgetB].every(n=>Number.isInteger(n)&&n>=0&&n<=367)){
    throw Error('Enter whole days from 0 to 367 for each person.');
  }
  const days=sharedDays(start,end,recordsA,recordsB,settings).dates;
  const works=(day,key)=>day.status==='both'||day.status===key;
  const options=[];
  let left=0,a=0,b=0;
  for(let right=0;right<days.length;right++){
    a+=Number(works(days[right],'a'));
    b+=Number(works(days[right],'b'));
    while(a>budgetA||b>budgetB){
      a-=Number(works(days[left],'a'));
      b-=Number(works(days[left],'b'));
      left++;
    }
    if(left>right)continue;
    const next=days[right+1];
    if(next&&a+works(next,'a')<=budgetA&&b+works(next,'b')<=budgetB)continue;
    const dates=days.slice(left,right+1);
    const leave=key=>dates.filter(d=>works(d,key)).map(d=>d.date);
    options.push({
      start:dates[0].date,end:dates.at(-1).date,length:dates.length,cost:a+b,
      a:leave('a'),b:leave('b'),
      holidays:dates.filter(d=>d.a.length||d.b.length||settings.extra?.includes(d.date))
        .map(d=>({...d,extra:settings.extra?.includes(d.date)||false}))
    });
  }
  return options.sort((x,y)=>y.length-x.length||x.cost-y.cost||x.start.localeCompare(y.start));
}

export function leaveCalendar(option,side,place,stamp){
  const days=option[side].map(date=>({
    date,name:'Vacation day · '+place,source:'CoolCode Holiday Clock',
    sourceUrl:'https://coolcode.ca/holidayclock/#vacation',
    note:'Proposed time off for '+option.start+' to '+option.end+'. Check before booking.'
  }));
  return ics(days,'Leave '+side.toUpperCase()+' · '+place,stamp);
}
