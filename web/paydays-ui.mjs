import {paydays} from './paydays.mjs';
import {regions, calendar} from './model.mjs';

const form = document.querySelector('form');
const output = document.querySelector('#output');
const fields = form.elements;
const monthName = i => new Intl.DateTimeFormat('en-CA', {month:'long', timeZone:'UTC'}).format(Date.UTC(2020,i,1));

function show(data) {
  const year = Number(fields.year.value);
  const dates = [year-1,year,year+1].flatMap(y => calendar({country:'CA',region:fields.region.value},y,{canadian:data.years[y]})).map(h=>h.date);
  const rows = paydays(fields.anchor.value,year,fields.policy.value,dates);
  const months = Array.from({length:12}, (_,i)=>rows.filter(r=>Number(r.paid.slice(5,7))===i+1));
  const extra = months.flatMap((m,i)=>m.length>=3?[monthName(i)]:[]);
  const heading=document.createElement('h2');
  heading.textContent=extra.length?'Three-paycheque months: '+extra.join(', '):'No three-paycheque months under these assumptions';
  const guide=document.createElement('p');
  guide.textContent=rows.length+' paydays in '+year+'. Parentheses show the scheduled date when a payday moves.';
  const body = document.createElement('tbody');
  months.forEach((m,i)=>{
    const tr=body.insertRow();
    const label=document.createElement('th');
    label.scope='row'; label.textContent=monthName(i); tr.append(label);
    tr.insertCell().textContent=m.map(r=>r.paid.slice(8)+(r.scheduled===r.paid?'':' (scheduled '+r.scheduled+')')).join(', ');
    tr.insertCell().textContent=m.length;
  });
  const table=document.createElement('table');const head=table.createTHead().insertRow();
  for(const name of ['Month','Pay dates','Count']) { const th=document.createElement('th'); th.scope='col';th.textContent=name;head.append(th); }
  table.append(body); output.replaceChildren(heading,guide,table);
}
try {
  const response=await fetch('./data/canada.json');
  if(!response.ok) throw Error();
  const data=await response.json();
  const years=Object.keys(data.years).map(Number).filter(y=>data.years[y-1]&&data.years[y+1]).sort((a,b)=>a-b);
  if(!years.length) throw Error();
  for(const year of years) fields.year.add(new Option(String(year),String(year)));
  fields.year.value=String(years.includes(new Date().getFullYear())?new Date().getFullYear():years[0]);
  for(const [id,name] of Object.entries(regions('CA'))) fields.region.add(new Option(name,id));
  fields.region.value='FED';
  form.addEventListener('submit',e=>{e.preventDefault();try {show(data);}catch(error){output.textContent=error.message;}});
  form.addEventListener('input',()=>{output.textContent='Select Show paydays to update your results.';});
  document.querySelector('#example').onclick=()=>{
    const year=Number(fields.year.value), jan1=Date.UTC(year,0,1), days=(5-new Date(jan1).getUTCDay()+7)%7;
    fields.anchor.value=new Date(jan1+days*86400000).toISOString().slice(0,10); fields.policy.value='scheduled'; show(data);
  };
  document.querySelector('fieldset').disabled=false;
} catch {output.textContent='The Canadian calendar could not load. Reload the page to try again.';}
