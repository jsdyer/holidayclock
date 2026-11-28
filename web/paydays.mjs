// The anchor is the nominal payroll date, before any bank or holiday adjustment.
export function paydays(anchor, year, adjustment, holidays = []) {
  const date = new Date(anchor + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(anchor) || !Number.isFinite(+date) ||
      date.toISOString().slice(0, 10) !== anchor) throw Error('Enter a valid scheduled payday.');
  if (!Number.isInteger(year) || year < 1900 || year > 2099) throw Error('Choose a supported year.');
  if (!['scheduled', 'previous', 'following'].includes(adjustment)) throw Error('Choose a holiday policy.');
  const day = 86400000;
  const start = Date.UTC(year, 0, 1), end = Date.UTC(year + 1, 0, 1);
  const closed = new Set(holidays);
  const iso = ms => new Date(ms).toISOString().slice(0, 10);
  const first = +date + Math.ceil((start - 14 * day - date) / (14 * day)) * 14 * day;
  const payments = [];
  for (let nominal = first; nominal < end + 14 * day; nominal += 14 * day) {
    let paid = nominal;
    if (adjustment !== 'scheduled') {
      const step = adjustment === 'previous' ? -day : day;
      while ([0, 6].includes(new Date(paid).getUTCDay()) || closed.has(iso(paid))) paid += step;
    }
    if (paid >= start && paid < end) payments.push({ scheduled: iso(nominal), paid: iso(paid) });
  }
  return payments;
}
