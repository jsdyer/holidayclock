// OpenHolidays public API. No credentials, cookies, visitor identifiers or referrer.
export const origin = 'https://openholidaysapi.org';
export function service(read = fetch) {
  const calls = new Map();
  return (resource, params = {}) => {
    const url = new URL(resource, origin);
    if (url.origin !== origin) throw Error('Unknown source.');
    for (const [k,v] of Object.entries(params)) if (v) url.searchParams.set(k, v);
    if (!url.pathname.startsWith('/Statistics/')) url.searchParams.set('languageIsoCode','EN');
    if (!calls.has(url.href)) {
      const request = read(url.href, {credentials:'omit',referrerPolicy:'no-referrer',
        signal:AbortSignal.timeout(22000),headers:{Accept:'application/json'}})
        .then(async r => {
          if (!r.ok) throw Error('OpenHolidays returned HTTP '+r.status+'.');
          const data = await r.json();
          if (!resource.startsWith('Statistics/') && !Array.isArray(data)) throw Error('Unexpected holiday response.');
          return {data,url:url.href,checked:new Date().toISOString()};
        }).catch(error => {calls.delete(url.href);throw error;});
      calls.set(url.href,request);
    }
    return calls.get(url.href);
  };
}
export function nameOf(item) {
  const names = item.name;
  const text = names?.find(n => n.language === 'EN')?.text || names?.[0]?.text;
  if (typeof text !== 'string' || !text.trim()) throw Error('A place or holiday name is missing.');
  return text;
}
export function options(items, parent = '', ancestors = []) {
  const choices = [];
  for (const item of items) {
    const code = item.code || item.isoCode;
    if (!code || typeof code !== 'string') throw Error('A source code is missing.');
    const label = parent + nameOf(item);
    choices.push({code,label,ancestors,groups:item.groups || [],subdivisions:item.subdivisions || []});
    choices.push(...options(item.children || [],label + ' › ',[...ancestors,code]));
  }
  return choices.sort((a,b) => a.label.localeCompare(b.label,'en'));
}
export function applicable(groups,region) {
  return groups.filter(g => !g.subdivisions.length ||
    region?.groups.some(item => item.code === g.code) ||
    g.subdivisions.some(item => item.code === region?.code));
}
function valid(s) {
  return typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().slice(0,10) === s;
}
export function years(...reports) {
  if (reports.some(d => !valid(d?.oldestStartDate) || !valid(d?.youngestStartDate)))
    throw Error('OpenHolidays could not confirm the years available.');
  const start = Math.max(...reports.map(d => Number(d.oldestStartDate.slice(0,4))));
  const end = Math.min(...reports.map(d => Number(d.youngestStartDate.slice(0,4))));
  if (start <= 1 || start > end || end - start > 300) return [];
  return Array.from({length:end-start+1}, (_,i)=>end-i);
}
export function calendarRows(rows, year, place, mode) {
  const first = year+'-01-01', last = year+'-12-31';
  // An API query can include subregions, e.g. the city of Augsburg for Bavaria.
  // Accept only the selected region, its parent rules, and nationwide holidays.
  const scopes = new Set([...(place.ancestors || []),place.region].filter(Boolean));
  const kept = rows.filter(r => {
    if (r.type !== mode || !valid(r.startDate) || !valid(r.endDate) || r.endDate < r.startDate ||
        typeof r.nationwide !== 'boolean') throw Error('OpenHolidays supplied an invalid record.');
    if (r.endDate < first || r.startDate > last) return false;
    if (!r.nationwide && r.subdivisions?.length && !r.subdivisions.some(item=>scopes.has(item.code))) return false;
    if (r.groups?.length && !r.groups.some(g=>g.code===place.group)) return false;
    return r.nationwide || place.region || (place.group && r.groups?.length);
  }).map(r => ({
    start:r.startDate < first ? first : r.startDate, end:r.endDate > last ? last : r.endDate,
    title:nameOf(r), half:r.temporalScope==='HalfDay',
    note:[...(r.tags||[]),...(r.comment?.length?[nameOf({name:r.comment})]:[])].join(' · ')
  })).sort((a,b)=>a.start.localeCompare(b.start));
  if (!kept.some(r=>!r.half)) throw Error('No full-day records for '+place.label+' in '+year+'. Choose a more specific region, another year or a different calendar.');
  return kept;
}
export function compare(year,a,b) {
  const days = [], runs = [];
  const dates = [a,b].map(rows => {
    const map = new Map();
    for (const row of rows) {
      if (row.half) continue;
      for (let t=Date.parse(row.start);t<=Date.parse(row.end);t+=86400000) {
        const key = new Date(t).toISOString().slice(0,10);
        if (!map.has(key)) map.set(key, new Set());
        map.get(key).add(row.title);
      }
    }
    return map;
  });
  for (let t=Date.UTC(year,0,1); t<Date.UTC(year+1,0,1);t+=86400000) {
    const day = new Date(t), date = day.toISOString().slice(0,10);
    const [left,right] = dates.map(m=>[...(m.get(date)||[])]);
    const status = left.length ? (right.length?'both':'a') : (right.length?'b':'none');
    const weekday = day.getUTCDay() % 6 !== 0;
    const run = runs.at(-1);
    if (status==='both') {
      if (days.at(-1)?.status==='both') {run.end=date;run.count++;}
      else runs.push({start:date,end:date,count:1});
    }
    days.push({date,month:day.getUTCMonth(),left,right,status,weekday});
  }
  const count = status=>days.filter(d=>d.status===status).length;
  return {days,runs,both:count('both'),a:count('a'),b:count('b'),
    longest:runs.slice().sort((a,b)=>b.count-a.count)[0],
    free:days.filter(d=>d.weekday && d.status==='none').length,
    sharedWeekdays:days.filter(d=>d.weekday && d.status==='both').length};
}
export function csv(days, labels, mode, sources) {
  const escape = v => '"'+(/^[\s]*[=+@-]/.test(v)?"'":"")+v.replaceAll('"','""')+'"';
  const rows = [['Date',...labels,'Calendar','Credit','Licence','Source A','Source B']];
  for (const d of days) rows.push([d.date,d.left.join(' / '),d.right.join(' / '),mode,
    'OpenHolidays API, full days only, compared by CoolCode.ca',
    'https://opendatacommons.org/licenses/odbl/1-0/',...sources]);
  return rows.map(r=>r.map(escape).join(',')).join('\r\n')+'\r\n';
}
