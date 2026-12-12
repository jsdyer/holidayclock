import {sharedDays} from './shared.mjs';
import {localDay} from './model.mjs';

const byId = id => document.getElementById(id);
const dateLabel = new Intl.DateTimeFormat('en-CA', {weekday:'short', month:'long', day:'numeric', timeZone:'UTC'});
const monthLabel = new Intl.DateTimeFormat('en-CA', {month:'short', timeZone:'UTC'});
const day = iso => new Date(iso + 'T12:00:00Z');
function node(tag, value) {
  const element = document.createElement(tag);
  element.textContent = value;
  return element;
}

function monthGrid(days, firstPlace, secondPlace) {
  const grid = node('table', '');
  const caption = grid.createCaption();
  caption.textContent = 'Green dates work for both. A only = ' + firstPlace + '. B only = ' + secondPlace + '. Grey dates are off for both.';
  const header = grid.createTHead().insertRow();
  for (const dayName of ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']) {
    const th = node('th',dayName);
    th.scope = 'col';
    header.append(th);
  }
  const body = grid.createTBody();
  let row = body.insertRow();
  const offset = (day(days[0].date).getUTCDay()+6)%7;
  for (let i = 0; i < offset; i++) row.insertCell();
  for (const d of days) {
    if (row.cells.length === 7) row = body.insertRow();
    const cell = row.insertCell();
    const name = {both:'Both', a:'A only', b:'B only', neither:'Off'}[d.status];
    cell.className = 'status-' + d.status;
    cell.append(node('strong',Number(d.date.slice(-2))), node('span',name));
    cell.title = [...d.a,...d.b].join(' / ') || name;
  }
  while (row.cells.length < 7) row.insertCell();
  return grid;
}

export function showShared(active) {
  byId('working-dates').hidden = !active;
  byId('holiday-dates').hidden = active;
  byId('working-toggle').setAttribute('aria-pressed', String(active));
  byId('holiday-toggle').setAttribute('aria-pressed', String(!active));
}

export function renderShared(comparison, label) {
  const {year, recordsA, recordsB} = comparison;
  const result = sharedDays(year + '-01-01', year + '-12-31', recordsA, recordsB);
  const a = label(comparison.a), b = label(comparison.b);
  const from = localDay();
  const startMonth = Number(from.slice(0,4)) === year ? Number(from.slice(5,7)) : 1;
  const groups = byId('work-months');
  groups.replaceChildren();
  byId('work-places').textContent = a + ' and ' + b;
  byId('work-year').textContent = year + ' · shared working days';
  byId('work-total').textContent = result.both;
  byId('work-side-a').textContent = result.a + ' working days only in ' + a;
  byId('work-side-b').textContent = result.b + ' working days only in ' + b;
  byId('work-neither').textContent = result.neither + ' weekends or holidays in both';
  const next = result.dates.find(d => d.date >= from && d.status === 'both');
  byId('work-next').textContent = next
    ? 'Next shared working date from today is ' + dateLabel.format(day(next.date)) + ', ' + year + '.'
    : 'There are no shared working days left in this selected year.';

  for (let month=1; month<=12; month++) {
    const days = result.dates.filter(d => Number(d.date.slice(5,7)) === month);
    const name = monthLabel.format(day(days[0].date));
    const count = days.filter(d => d.status === 'both').length;
    const button = node('button', name);
    button.type = 'button';
    button.append(node('strong', count));
    button.setAttribute('aria-label', name + ' · ' + count + ' shared working days');
    button.setAttribute('aria-controls', 'work-detail');
    const bar = node('span', '');
    bar.style.width = (count / 31 * 100) + '%';
    button.append(bar);
    groups.append(button);
    function select() {
      for (const sibling of groups.children) sibling.setAttribute('aria-pressed', String(sibling === button));
      const detail = byId('work-detail');
      const title = node('h3', name + ' ' + year + ' · ' + count + ' shared working days');
      detail.replaceChildren(title, monthGrid(days, a, b));
      const list = node('ul', '');
      for (const d of days.filter(d => d.a.length || d.b.length)) {
        const causes = [];
        if (d.a.length) causes.push(a + ' — ' + d.a.join(', '));
        if (d.b.length) causes.push(b + ' — ' + d.b.join(', '));
        const item = node('li', '');
        item.append(node('strong', dateLabel.format(day(d.date)) + ' · '), causes.join(' / '));
        if ([0,6].includes(day(d.date).getUTCDay())) item.append(' (already a weekend)');
        list.append(item);
      }
      detail.append(list.children.length ? list : node('p', 'Neither calendar lists a public holiday this month.'));
      byId('plan-month').dataset.start = days[0].date;
      byId('plan-month').dataset.end = days.at(-1).date;
      byId('plan-month').textContent = 'Customise ' + name + ' in the planner';
    }
    button.addEventListener('click', select);
    if (month === startMonth) button.setAttribute('data-initial', '');
  }
  groups.querySelector('[data-initial]').click();
}
