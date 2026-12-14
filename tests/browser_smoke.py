"""Exercise comparisons, privacy boundaries and working-day counts at a project subpath."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

def check_breaks(browser,root):
    """An extra country and a group exercise choices outside the shortcuts."""
    import json
    from urllib.parse import urlsplit,parse_qs
    def localized(text):
        return [{'language':'EN','text':text}]
    def fake(route):
        url=urlsplit(route.request.url)
        path=url.path
        args=parse_qs(url.query)
        cc=args.get('countryIsoCode',[''])[0]
        assert 'referer' not in route.request.headers
        if path=='/Countries':
            data=[{'isoCode':k,'name':localized(v)} for k,v in [('DE','Germany'),('ZA','South Africa'),('BE','Belgium'),('BR','Brazil')]]
        elif path=='/Subdivisions':
            data=[{'code':'DE-BY','name':localized('Bavaria')}] if cc=='DE' else []
        elif path=='/Groups':
            data=[{'code':k,'name':localized(k)} for k in ['BE-DE','BE-FR']] if cc=='BE' else []
        elif path.startswith('/Statistics/'):
            blank=cc=='BR' and path.endswith('SchoolHolidays')
            data={'oldestStartDate':'0001-01-01' if blank else '2023-12-01',
                  'youngestStartDate':'0001-01-01' if blank else '2027-01-01'}
        else:
            kind=path.removeprefix('/').removesuffix('Holidays')
            assert kind in ['School','Public']
            start='2026-02-06' if cc=='DE' else '2026-02-08'
            data=[{'type':kind,'name':localized('Winter <b>break</b>'),'nationwide':True,
                   'startDate':start,'endDate':'2026-02-10','temporalScope':'FullDay'}]
            if cc=='BE' and kind=='School':
                assert args['groupCode']==['BE-FR']
        route.fulfill(status=200,content_type='application/json',body=json.dumps(data),
                      headers={'Access-Control-Allow-Origin':'*'})
    for width in [320,1240]:
        pg=browser.new_page(viewport={'width':width,'height':880})
        faults=[]
        pg.on('pageerror',lambda e:faults.append(str(e)))
        pg.route('https://**/*',lambda r:r.abort())
        pg.route('https://openholidaysapi.org/**',fake)
        pg.goto(root+'school-breaks.html')
        pg.wait_for_selector('#answer')
        assert pg.locator('#numbers strong').first.inner_text()=='3'
        assert pg.locator('#months button').count()==12
        assert 'Winter <b>break</b>' in pg.inner_text('#detail')
        pg.locator('#months button').nth(6).click()
        assert 'July 2026' in pg.inner_text('#detail')
        assert 'month=7' in pg.url
        pg.reload()
        pg.wait_for_selector('#answer')
        assert 'July 2026' in pg.inner_text('#detail')
        assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth')
        pg.select_option('#country-b','BE')
        pg.wait_for_selector('#group-b:enabled')
        pg.select_option('#group-b','BE-FR')
        pg.click('#load')
        pg.wait_for_selector('#answer')
        assert 'Belgium' in pg.inner_text('#numbers')
        assert 'bg=BE-FR' in pg.url
        pg.select_option('#country-b','BR')
        pg.wait_for_function("document.querySelector('#notice').textContent.includes('No school break')")
        assert pg.locator('#answer').is_hidden()
        assert pg.locator('#load').is_disabled()
        pg.select_option('#mode','Public')
        pg.click('#load')
        pg.wait_for_selector('#answer')
        assert 'Weekdays clear' in pg.inner_text('#numbers')
        assert not faults, faults
        pg.close()


def main():
    screenshots=ROOT/'browser-checks';screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT/'dist',Path(temporary)/'holidayclock')
        server=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=temporary));threading.Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as p:
                browser=p.chromium.launch(executable_path=os.environ.get('CHROME_BIN'));page=browser.new_page(viewport={'width':1280,'height':1000});errors=[];outbound=[]
                page.on('pageerror',lambda error:errors.append(str(error)))
                page.on('request',lambda request:outbound.append(request.url) if 'canada-holidays.ca' in request.url else None)
                page.goto(f'http://127.0.0.1:{server.server_port}/holidayclock/')
                page.locator('#results').wait_for(state='visible')
                page.locator('[data-example-side="b"]').click()
                page.wait_for_function("document.querySelector('#working-count').textContent === '5'")
                page.locator('[data-example-side="a"]').click()
                page.wait_for_function("document.querySelector('#working-count').textContent === '4'")
                page.locator('#year').fill('2026');page.locator('#compare-button').click()
                page.wait_for_function("document.querySelector('#status').textContent.includes('2026 comparison ready')")
                page.locator('[data-vacation]').click()
                page.locator('#vacation-result').wait_for(state='visible')
                assert page.locator('#vacation-length').inner_text()=='9 days together'
                assert 'Family Day' in page.inner_text('#vacation-holidays')
                assert 'year=2027&day=2027-02-15' in page.locator('#vacation-holidays a').first.get_attribute('href')
                assert 'Heritage Day' in page.inner_text('#vacation-holidays')
                with page.expect_download() as saved:
                    page.locator('#leave-ics-a').click()
                assert saved.value.suggested_filename=='holidayclock-leave-a-2027-02-13.ics'
                assert 'DTSTART;VALUE=DATE:20270216' in saved.value.path().read_text()
                page.locator('#budget-a').fill('0')
                assert page.locator('#vacation-result').is_hidden()
                page.locator('#vacation-submit').click()
                page.locator('#vacation-result').wait_for(state='visible')
                assert page.locator('#leave-ics-a').is_hidden()
                page.set_viewport_size({'width':320,'height':800})
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                page.set_viewport_size({'width':1280,'height':1000})
                assert page.inner_text('#count-a')=='11' and page.inner_text('#count-b')=='6'
                assert '6 shared' in page.inner_text('#overlap')
                assert 'Family Day in A and Heritage Day in B' in page.inner_text('#overlap')
                assert page.locator('#ns-scope').is_visible()
                assert 'Separate Remembrance Day Act' in page.inner_text('#rows')
                assert 'Thanksgiving is a retail closing day' in page.inner_text('#rows')
                page.locator('#filter').fill('Truth and Reconciliation');assert page.locator('.holiday-row').count()==1
                page.locator('#filter').fill('<img onerror=alert(1)>');assert page.locator('.holiday-row').count()==0;assert page.locator('img').count()==0
                page.locator('#filter').fill('')
                page.locator('#start').fill('2026-09-28');page.locator('#end').fill('2026-10-02');page.locator('#planner-button').click()
                page.locator('#planner-result').wait_for(state='visible');assert page.locator('#working-count').inner_text()=='4'
                assert 'Truth and Reconciliation' in page.locator('#day-list').text_content()
                page.locator('#extra').fill('2026-10-01')
                assert page.locator('#planner-result').is_hidden()
                page.locator('[data-window="7"]').click()
                page.locator('#planner-result').wait_for(state='visible')
                assert '7 included dates' in page.locator('#count-breakdown').inner_text()
                assert page.locator('#extra').input_value() == '2026-10-01'
                with page.expect_download() as info:page.locator('#ics-a').click()
                assert info.value.suggested_filename.endswith('.ics')
                page.locator('#country-b').select_option('US');page.locator('#region-b').select_option('WA');page.locator('#compare-button').click()
                page.wait_for_function("document.querySelector('#table-b').textContent.includes('Washington')")
                assert not page.locator('#ns-scope').is_visible()
                assert 'Separate Remembrance Day Act' not in page.inner_text('#rows')
                assert not outbound,outbound
                before=page.locator('#rows').inner_text();page.route('https://canada-holidays.ca/**',lambda route:route.fulfill(status=503,body='unavailable'))
                page.locator('#year').fill('2024');page.locator('#compare-button').click();page.wait_for_function("document.querySelector('#status').textContent.includes('previous comparison is unchanged')")
                assert page.locator('#rows').inner_text()==before
                page.screenshot(path=str(screenshots/'desktop.png'),full_page=True);page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth');page.screenshot(path=str(screenshots/'mobile.png'),full_page=True)
                assert not errors,errors
                # Exercise the direct search landing page in a fresh browser context.
                case_page = browser.new_page(viewport={'width': 390, 'height': 844})
                case_page.route('https://**/*', lambda route: route.abort())
                case_page.goto(f'http://127.0.0.1:{server.server_port}/holidayclock/bc-business-days.html')
                case_page.wait_for_function("() => {const q=s=>document.querySelector(s);return q('#region-a').value==='BC' && !q('#planner-result').hidden && q('#working-count').textContent.trim()!=='';}")
                assert case_page.locator('link[rel="canonical"]').get_attribute('href') == 'https://coolcode.ca/holidayclock/bc-business-days.html'
                assert case_page.locator('h1').inner_text() in case_page.title()
                assert case_page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                map_url = f'http://127.0.0.1:{server.server_port}/holidayclock/canadian-holiday-map.html'
                case_page.goto(f'http://127.0.0.1:{server.server_port}/holidayclock/#vancouver-scotland')
                case_page.locator('#working-dates').wait_for(state='visible')
                assert case_page.locator('#region-b').input_value() == 'SCT'
                assert 'GOV.UK' in case_page.inner_text('#source-status')
                assert case_page.locator('#work-months button').count() == 12
                case_page.locator('#work-months button').nth(5).click()
                count = case_page.inner_text('#work-months button[aria-pressed=true] strong')
                assert case_page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                case_page.locator('#plan-month').click()
                case_page.locator('#planner-shared').wait_for(state='visible')
                assert case_page.inner_text('#working-count') == count
                assert case_page.locator('#planner-side').input_value() == 'both'
                case_page.locator('#holiday-toggle').click()
                assert case_page.locator('#holiday-dates').is_visible()
                case_page.locator('#working-toggle').click()
                assert 'Jun' in case_page.inner_text('#work-detail')
                assert case_page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                case_page.goto(map_url)
                case_page.locator('#map-day').wait_for(state='visible')
                assert case_page.locator('.tiles li').count() == 13
                year = case_page.locator('#map-year').input_value()
                day = case_page.locator('#map-day option').last.get_attribute('value')
                row = case_page.locator(f'details[data-source-year="{year}"] tr[data-day="{day}"]')
                expected_names = row.locator('td').last.text_content()
                case_page.locator('#map-day').select_option(day)
                assert case_page.locator('#federal-name').inner_text() == expected_names
                case_page.reload()
                assert case_page.locator('#map-day').input_value() == day
                assert case_page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                check_breaks(browser,f'http://127.0.0.1:{server.server_port}/holidayclock/')
                browser.close()
            print('Browser checks passed: Canadian and international calendars, working days, ICS, preserved results, mobile layout')
        finally:server.shutdown()
if __name__=='__main__':main()
