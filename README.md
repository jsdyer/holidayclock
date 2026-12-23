# Holiday Clock

Compare two country or regional holiday calendars, export a calendar, and count working days using explicit assumptions. The app runs at https://coolcode.ca/holidayclock/ without an account or key.

<!-- coolcode:guide -->
The September 28 to October 2, 2026 example opens with four working days in B.C. and five in Nova Scotia when both endpoints are included. Compare any supported countries and first-level regions, with British Columbia and Nova Scotia as the starting pair. Canada can use nominal or observed dates; other calendars retain their own substitute rules. Export a comparison CSV, dated JSON receipt or all-day ICS calendar. The working-day planner uses public holidays, your selected weekend weekdays and extra closure dates, counting each date once. Confirm applicable workplace rules: these community calendars are not statutory or ATIP deadline advice.
The biweekly pay calendar lists each payday and can move weekend and observed-holiday payments using your employer’s rule.
The comparison explains shared dates with different names. In 2026 all six Nova Scotia general paid holidays fall on dates that British Columbia also lists. Nova Scotia has separate rules for Remembrance Day and retail closings.
The Canadian holiday map groups the saved provincial and territorial calendars by observed date. Choose the February Monday to see where Family Day, Louis Riel Day, Islander Day and Heritage Day appear.
**Vancouver with Glasgow or Edinburgh** opens shared working days for British Columbia and Scotland. Choose a month to find dates when both places work or see which holiday affects just one. Choose both calendars in the planner for a custom range.
**School breaks** finds dates when both places have a listed break. Try Bavaria with South Africa, then select a month to see the names behind the overlap. Switch to public holidays for weekdays clear of full-day listings.
**Plan time off together** ranks shared breaks by length with separate leave allowances. Try four days each in BC and Nova Scotia for 2027. Both can take February 13–21 off by booking February 16–19, assuming the listed Monday holiday and a Saturday–Sunday weekend.
<!-- /coolcode:guide -->

[Plan time off together](https://coolcode.ca/holidayclock/#vacation) opens the shared vacation planner for the following calendar year by default. Choose a compared year or the working-day planner’s custom range, including its start and end settings. Both calendars use the planner’s weekend and extra closure settings. Public holidays are computed separately with the selected Canadian date rule. Workplace rules and substitutions can vary.

Every listed interval is as long as possible within its dates and budgets. A sliding window counts each person’s required working days independently. The list ranks by consecutive days off, then fewer total days of leave and then earlier start. Each ICS file includes only one person’s proposed leave days. Choose Compare across Canada to pass a listed holiday date to the Canadian map when the observed date is available in the bundled calendars. Holidays and weekends are already free. The dates and allowances stay in the browser. For a Canadian year outside the saved files, only the year goes to Canada Holidays.

[Open Vancouver with Glasgow or Edinburgh →](https://coolcode.ca/holidayclock/#vancouver-scotland)

The planner starts on the browser’s local date. Its seven-day and thirty-day shortcuts include today and both endpoints. The month shortcut covers the full current month. These keep the selected calendar, weekends and extra closures, and the day list names each public holiday and closure even when they overlap. The separate BC next-30-days page still excludes today by default.

## Use it

1. Choose both countries and, where available, a province, territory or state. Canada requires a province, territory or the federal calendar. Other countries permit country-wide rules.
2. Pick a year from 2013 to 2038 and compare. The defaults are BC and Nova Scotia. Presets are shortcuts, not the supported list.
3. Search names or dates, or show dates that occur in only one calendar. Counts refer to distinct dates; the same date can contain different named holidays.
4. Download the full comparison as CSV or JSON, or either calendar as an ICS file. These are downloaded files, not automatically updating calendar subscriptions. Filters do not remove records from exports.
5. In the working-day planner, select one calendar or both. Set a range, non-working weekdays, endpoint inclusion and optional extra closures. Public holidays include the bank holiday dates returned by GOV.UK for covered UK regions. Other types from the rule library are informational. Every date is classified once, with weekends taking precedence over holidays.

A useful example is September 30, 2026. The BC and federal source calendars include National Day for Truth and Reconciliation. It is not shown as a general NS paid holiday. This does not describe all NS public-sector or individual employer arrangements. Nova Scotia Remembrance Day has separate legislation and is not included in this source’s NS paid-holiday set.

The [Canadian holiday map](https://coolcode.ca/holidayclock/canadian-holiday-map.html) reads the retained Canadian years in the monthly snapshot. The observed date groups the source rows, including holidays with different names on the same date. Numbered map tiles match the holiday key. The federal flag is separate from the 13 provinces and territories. The initial map and dated source tables are available without JavaScript. Selecting a year or date updates a shareable URL. Other Canadian years remain available in the two-calendar calculator.

## Sources and date meanings

Canada Holidays is a community-maintained project with links to provincial sources, not an official government API. The public API supports 2013–2038. The page shows the capture date and years in the local cache. Each refresh replaces that four-year rolling window. Source: https://canada-holidays.ca/api

Canadian nominal dates are the named holiday dates. Observed dates select the source's observedDate field. Whether that is a day off for a particular worker depends on employment rules and substitutions. The federal calendar refers to the source's federal flag, not every workplace in Canada.

The main calculator’s 207 country choices include Canada. Outside the Canadian and UK regional records described here, the main calculator derives holidays locally using date-holidays 3.39.2. Country-wide rules can omit local holidays. Religious dates, one-off declarations, future legislative changes and historical rules need confirmation. The app displays the library's supplied English labels and public/bank/observance/optional/school categories without upgrading them into legal entitlements. Source: https://github.com/commenthol/date-holidays

The library's calendar data is CC BY-SA 4.0, by commenthol and contributors, with source attributions in web/vendor/DATE-HOLIDAYS-LICENSE.txt. Code is ISC; bundled dependency licences are in web/vendor/BUNDLE-LICENSE.txt. This app does not modify the upstream calendar rules. Exported international calendar records retain source attribution; their data remains subject to CC BY-SA 4.0. Licence: https://creativecommons.org/licenses/by-sa/4.0/

For calendar years using local rules, substitute dates follow the library’s calendar-year output: for example, Washington’s December 31, 2021 observed New Year holiday belongs to the 2021 calendar, even though its named holiday is January 1, 2022. Canadian observed dates preserve their nominal date in each record.

The planner accepts endpoints up to 366 days apart, so including both can count 367 calendar dates. It loads coverage for every year in that range, including cross-year and fiscal-year ranges. It is a generic calendar calculation, not a statutory, court, tax or ATIP deadline calculator. Dates use calendar-day arithmetic at UTC noon to avoid daylight-saving shifts.

## International school breaks and public holidays

[Compare school breaks](https://coolcode.ca/holidayclock/school-breaks.html) opens a separate live comparison. Choose two countries, regions or school groups and a year. Press **Compare dates**. Each row shows one month from day one. The number on the right counts dates listed in both. Select a month to inspect every contributing full day. The link keeps both choices, the year, calendar type and month. Opening the link requests the current records, so a correction can change the result.

On 12 December 2026, the 2026 school calendars for Bavaria and South Africa shared 22 full dates. The longest stretch ran from 30 March through 7 April, when the Bavarian Easter holidays overlapped the South African autumn break. A December break continuing into January counts only through 31 December. Try the public holiday view to count Monday through Friday dates with no listed full-day public holiday on either calendar. These dates describe calendar overlap. Schools, employers and local working hours vary.

### Source, reuse and date rules

This view contains information from [OpenHolidays API](https://www.openholidaysapi.org/en/), available under the [Open Database Licence 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See the [project FAQ and original sources](https://www.openholidaysapi.org/en/faq/). Exported daily calendar comparisons carry that licence and include source links. The full transformation is available in [breaks.mjs](web/breaks.mjs). The main calculator and its own exports remain separate.

- [Countries](https://openholidaysapi.org/Countries?languageIsoCode=EN) supplies supported ISO country codes. Join Subdivisions and Groups on the service’s own codes. A regional record qualifies for its selected area or a child area. A city-only holiday in Augsburg does not apply across Bavaria. A school group applies only when selected.
- Statistics/SchoolHolidays and Statistics/PublicHolidays supply the first and last country-level holiday starts. The year list intersects these ranges. Coverage can be partial within them. A missing range or no matching full-day records prompts a change of calendar, region or year.
- SchoolHolidays and PublicHolidays return separate inclusive local date intervals. Clip each interval to the year and count each date once per place. The overlap includes weekends. Half days appear with source notes and stay outside the counts. Choosing a month changes the display only. The CSV covers the whole year.
- The [browser client](web/breaks-ui.mjs) reads public JSON on demand. No server collector or credential is required. Refresh the page to obtain a new response. Each source panel shows its retrieval time and original JSON link.

## Privacy and requests

No keys or registration. Opening School breaks loads the example or linked places from openholidaysapi.org. Changes can send the country code, regional code, group, calendar type and calendar year to that service. Requests omit credentials and referrers. Choices appear in the shareable URL fragment. The main calculator’s private workplace closures and plans stay separate.

The main calculator keeps plans and extra closures in tab memory. International rule calendars use the local bundle. Canadian years already cached need no upstream request. An uncached Canadian year sends only a year parameter to canada-holidays.ca using a request with no credentials or referrer. Network providers still see ordinary connection metadata. Downloads remain under your control. The shared CoolCode counter records aggregate opens and excludes form inputs.

Provider failures preserve the last valid comparison and count. Invalid data cannot enter the Canadian cache. Changing a comparison while a request is pending cannot let a late response overwrite a newer comparison. The source timestamp is displayed separately from the receipt generation time.

## Expand or customize

Edit [web/breaks-config.mjs](web/breaks-config.mjs) to add another example. Use the School breaks page to compare a new pair and copy a, b, year and mode from the link. Add ar or br for subdivisions and ag or bg for groups where relevant. The first example opens by default. Country choices always come from the source. Run the build and checks below, then push to main for the Pages deployment.

Edit web/config.json to change defaultA, defaultB, presets, weekendDays or seedYearOffsets. Country and region options come from the library rather than a fixed showcase list. Use codes available through countries and regions in web/model.mjs. Canadian provinces use two-letter codes and FED selects the federal calendar. The date range cannot exceed the Canadian API's 2013–2038 coverage unless its contract and app validation are reviewed together.

Add extra workplace closures directly in the planner. To change permanent calendar rules, update the vendored date-holidays release deliberately and preserve its licences, attributions and bundle reproducibility. Its 1.5 MB bundle is used for a concrete purpose: global, offline holiday calculations without passing user plans to a service. No npm installation is needed to build or run this app.

## UK calendar source and reuse

The [GOV.UK Bank Holidays API](https://www.api.gov.uk/gds/bank-holidays/) provides [one JSON document](https://www.gov.uk/bank-holidays.json) by public GET. No registration, keys, cookies or visitor requests are required. The monthly workflow checks all three divisions, coverage, dates and titles, then retains the capture in web/data/uk.json. The first capture on 12 December 2026 covered 2021–2029. Refer to the current capture for available years.

Join on division and calendar date for service schedules, transit comparisons or forecast annotations. Use the event title and notes to label substitute days. England and Wales share one list. Scotland and Northern Ireland each have their own list. The Scotland list covers both Glasgow and Edinburgh. Local council, school, workplace and paid-leave rules can differ. Use the published bank holiday date as supplied, without adding a second date for the weekend. In covered years this replaces the regional public rules. UK country-wide dates, additional observances and uncovered years use the local rule library. Source credit travels with each UK event in the downloads.

[GOV.UK bank holidays](https://www.gov.uk/bank-holidays). Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).

The Shared working days view counts Monday through Friday on the same local calendar date, regardless of time zone. Each cell shows whether both, one or neither calendar is working. The planner applies the same custom weekends and extra closures to both, and can cross year boundaries. The monthly view always uses its own Monday through Friday baseline. For example, Scotland lists a World Cup bank holiday for 15 June 2026 and B.C. has no public holiday that day. That leaves 21 shared June workdays.

## Refresh

The scheduled refresh runs both collectors. To repeat the refresh locally run

```sh
python3 scripts/refresh.py
python3 scripts/refresh_uk.py
```

The collector fetches the configured rolling years, validates every response and atomically replaces web/data/canada.json only after all years succeed. GitHub Actions runs this monthly and on manual dispatch when refresh_data is selected. It retains the cache in Git history and builds the captured commit. Ordinary pushes and PRs build offline from the retained cache. A failed refresh prevents deployment and preserves the last successful site. GitHub can suspend public-repository schedules after 60 days without repository activity.

The international rule library is not updated automatically. Review upstream changes and update its version and reviewedAt in config when deliberately replacing the bundle.

## Build and check

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m http.server 8000 --directory dist
```

Node tests cover leap dates, fiscal-year ranges, Canadian jurisdiction differences, observed substitutes, duplicate closures, CSV safety, ICS folding and source failure preservation. Python tests cover the static builder and atomic refresh. CI also runs the browser flow and narrow-screen check in tests/browser_smoke.py at a project subpath.

The app source is in web/, with transformations in model.mjs, Canadian cache handling in service.mjs and DOM code in app.mjs. The Pages build is in scripts/build.py. Keep all app assets relative, do not add a CNAME, and keep tool.json and this practical guide aligned with behaviour.

<!-- schedule-reliability -->
## Schedule reliability

GitHub Actions schedules refreshes through [pages.yml](.github/workflows/pages.yml). GitHub can disable public schedules after 60 days of inactivity. The weekly [schedule guard](.github/workflows/schedule-guard.yml) asks GitHub to keep the listed workflows and the guard itself enabled. It can restore workflows disabled for inactivity, respects manual disables and never collects data.

The [CoolCode VPS watchdog](https://github.com/jsdyer/jsdyer.github.io/tree/main/services/refresh-watchdog) checks the central registry every five minutes. With GitHub App access, it can request an overdue run through GitHub Actions after a grace period. A dispatch alone does not confirm publication. Compare the [run history](https://github.com/jsdyer/holidayclock/actions) with the published timestamps in the [target list](https://github.com/jsdyer/jsdyer.github.io/blob/main/services/refresh-watchdog/targets.json).
<!-- /schedule-reliability -->

## Ready-to-use example

[How Many Business Days Are in the Next 30 Days in BC?](https://coolcode.ca/holidayclock/bc-business-days.html) opens this scenario in the same tool. Open a 30-day window for British Columbia with weekends and public holidays applied. The planner shows the dates counted, its inclusive endpoint settings and each exclusion. Change the dates or add a business closure.
