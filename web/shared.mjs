import {calendar, countDays, validDate} from './model.mjs';

const divisions = { ENG: 'england-and-wales', WLS: 'england-and-wales', SCT: 'scotland', NIR: 'northern-ireland' };

export function divisionFor(place) {
  return place.country === 'GB' ? divisions[place.region] : undefined;
}

// GOV.UK publishes the actual bank holiday, including a substitute where applicable.
// Replace the whole public set in covered years, never merge nominal and substitute days.
export function regionalCalendar(place, year, settings, uk) {
  const division = divisionFor(place);
  if (!division || !uk?.years?.includes(year)) return calendar(place, year, settings);
  const events = uk.divisions[division].filter(event => event.date.startsWith(year + '-'));
  if (!events.length) throw Error('The selected UK bank holiday calendar is incomplete.');
  const records = events.map(event => ({
    id: division + '-' + event.date,
    name: event.title, date: validDate(event.date), nominalDate: null, type: 'public',
    substitute: /substitute/i.test(event.notes), note: event.notes,
    source: 'GOV.UK bank holidays', sourceUrl: 'https://www.gov.uk/bank-holidays#' + division,
    attribution: uk.attribution + ' ' + uk.licence
  }));
  if (settings.allTypes) {
    records.push(...calendar(place, year, settings).filter(event => event.type !== 'public'));
    records.sort((a,b) => a.date.localeCompare(b.date));
  }
  return records;
}

function sideDays(start, end, records, settings) {
  const publicDays = records.filter(event => event.type === 'public');
  const names = new Map();
  for (const event of publicDays) {
    if (!names.has(event.date)) names.set(event.date, []);
    names.get(event.date).push(event.name);
  }
  return {...countDays(start, end, publicDays, settings), names};
}

// Count local calendar dates, independent of DST and time zone. Both sides use
// the same included endpoints, weekend settings and custom closures.
export function sharedDays(start, end, recordsA, recordsB, settings = {}) {
  const a = sideDays(start, end, recordsA, settings);
  const b = sideDays(start, end, recordsB, settings);
  const result = {both: 0, a: 0, b: 0, neither: 0, dates: []};
  a.dates.forEach(({date, type}, i) => {
    const first = type === 'working', second = b.dates[i].type === 'working';
    const status = first ? second ? 'both' : 'a' : second ? 'b' : 'neither';
    result[status]++;
    result.dates.push({date, status, a: a.names.get(date) || [], b: b.names.get(date) || []});
  });
  return result;
}
