const chart = document.querySelector('#holiday-map');
const year = document.querySelector('#map-year');
const day = document.querySelector('#map-day');
const key = document.querySelector('#map-key');
const recordYears = new Map();
for (const section of document.querySelectorAll('details[data-source-year]')) {
  recordYears.set(section.dataset.sourceYear, [...section.querySelectorAll('tr[data-day]')]);
}

function showDate(row) {
  day.value = row.dataset.day;
  chart.dataset.day = row.dataset.day;
  document.querySelector('#map-title').textContent = row.querySelector('time').textContent;
  document.querySelector('#federal-name').textContent = row.cells[2].textContent;
  key.replaceChildren(...[...row.querySelectorAll('li')].map(item => item.cloneNode(true)));
  const entries = [...key.children];
  for (const tile of chart.querySelectorAll('[data-code]')) {
    const matches = entries.filter(entry => entry.dataset.places.split(' ').includes(tile.dataset.code));
    tile.dataset.key = matches[0]?.dataset.key || '';
    tile.querySelector('span').textContent = matches.map(item => item.dataset.key).join('+') || '—';
    const names = matches.map(entry => entry.querySelector('strong').textContent).join(', ') || 'No entry';
    const link = tile.querySelector('a');
    link.setAttribute('aria-label', tile.dataset.name + ' calendar source: ' + names);
    link.title = tile.dataset.name + ': ' + names;
  }
}

function selectYear(selectedDay, preferredName) {
  const rows = recordYears.get(year.value);
  const options = rows.map(row => {
    const names = [...row.querySelectorAll('li strong')].map(item => item.textContent);
    return new Option(row.querySelector('time').textContent + ' · ' + names.join(' / '), row.dataset.day);
  });
  day.replaceChildren(...options);
  const chosen = rows.find(row => row.dataset.day === selectedDay)
    || rows.find(row => [...row.querySelectorAll('li strong')].some(item => item.textContent === preferredName))
    || rows[0];
  showDate(chosen);
}

function shareSelection() {
  const address = new URL(location.href);
  address.searchParams.set('year', year.value);
  address.searchParams.set('day', day.value);
  history.replaceState(null, '', address);
}

const params = new URLSearchParams(location.search);
if (recordYears.has(params.get('year'))) year.value = params.get('year');
selectYear(params.get('day') || chart.dataset.day, 'Family Day');
year.addEventListener('change', () => {
  selectYear('', key.querySelector('strong')?.textContent);
  shareSelection();
});
day.addEventListener('change', () => {
  showDate(recordYears.get(year.value).find(row => row.dataset.day === day.value));
  shareSelection();
});
chart.querySelector('.controls').hidden = false;
