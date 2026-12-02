"""Publish an offline comparison of the observed dates in the Canadian source."""
from collections import defaultdict
from datetime import date
from html import escape
from urllib.parse import urlsplit
import json
from refresh import validate
from search_metadata import add_search_metadata

# Tile positions are schematic. Codes are the jurisdictions used by Canada Holidays.
TILES = [
    ("YT", "Yukon", 1, 1), ("NT", "Northwest Territories", 2, 1),
    ("NU", "Nunavut", 3, 1), ("NL", "Newfoundland and Labrador", 7, 1),
    ("BC", "British Columbia", 1, 2), ("AB", "Alberta", 2, 2),
    ("SK", "Saskatchewan", 3, 2), ("MB", "Manitoba", 4, 2), ("QC", "Quebec", 6, 2),
    ("ON", "Ontario", 5, 3), ("NB", "New Brunswick", 6, 3),
    ("PE", "Prince Edward Island", 7, 3), ("NS", "Nova Scotia", 7, 4),
]
NAMES = {code: name for code, name, *_ in TILES}
TITLE = "Canadian holiday map by province and territory"
DESCRIPTION = "Choose an observed date to see which holiday names appear in each of Canada’s 13 provincial and territorial calendars and in the separate federal calendar."


def dates_by_year(snapshot):
    years = {}
    for year, rows in sorted(snapshot["years"].items()):
        grouped = defaultdict(list)
        for row in validate({"holidays": rows}, int(year)):
            grouped[row["observedDate"]].append(row)
        years[year] = {day: sorted(group, key=lambda r: (-len(r["provinces"]), r["nameEn"], r["id"]))
                       for day, group in sorted(grouped.items())}
    return years


def pretty(day):
    return date.fromisoformat(day).strftime("%B %d, %Y").replace(" 0", " ")


def markers(records, code):
    return [str(i + 1) for i, row in enumerate(records)
            if any(place["id"] == code for place in row["provinces"])]


def jurisdiction_sources(years):
    sources = {}
    for days in years.values():
        for group in days.values():
            for record in group:
                for place in record["provinces"]:
                    link = place.get("sourceLink") or place.get("sourceLinkEn", "")
                    parsed = urlsplit(link)
                    if parsed.scheme == "https" and parsed.hostname and not parsed.username and not parsed.password:
                        sources[place["id"]] = link
    return sources


def tile_map(records, sources):
    tiles = []
    for code, name, column, row in TILES:
        keys = markers(records, code)
        label = ", ".join(records[int(k) - 1]["nameEn"] for k in keys) or "No entry"
        tiles.append(f'<li style="--col:{column};--row:{row}" data-code="{code}" data-name="{escape(name)}" data-key="{keys[0] if keys else ""}">'
                     f'<a href="{escape(sources.get(code, "https://canada-holidays.ca/"), quote=True)}" '
                     f'aria-label="{escape(name)} calendar source: {escape(label)}" title="{escape(name)}: {escape(label)}"><b>{code}</b>'
                     f'<span>{"+".join(keys) or "—"}</span></a></li>')
    return "".join(tiles)


def record_list(records):
    items = []
    for i, row in enumerate(records):
        codes = sorted({p["id"] for p in row["provinces"]})
        if set(codes) - NAMES.keys():
            raise ValueError("Canadian holiday contains an unknown jurisdiction")
        key = str(i + 1)
        where = " · ".join(codes) or "No province or territory listed"
        nominal = ""
        if row["date"] != row["observedDate"]:
            nominal = f'<small>Named date {escape(pretty(row["date"]))}</small>'
        items.append(f'<li data-key="{key}" data-places="{" ".join(codes)}">'
                     f'<span class="swatch" aria-hidden="true">{key}</span><div><strong>{escape(row["nameEn"])}</strong>'
                     f'<small>{where}</small>{nominal}</div></li>')
    return "".join(items)


def source_records(years):
    sections = []
    for year, groups in years.items():
        rows = []
        for day, group in groups.items():
            rows.append(f'<tr data-day="{day}"><th scope="row"><time datetime="{day}">{pretty(day)}</time></th>'
                        f'<td><ol class="entries">{record_list(group)}</ol></td>'
                        f'<td>{escape(federal_names(group))}</td></tr>')
        sections.append(f'<details data-source-year="{year}"><summary>{year} calendar records</summary>'
                        '<table><thead><tr><th>Observed date</th><th>Holiday and jurisdictions</th>'
                        f'<th>Federal entry</th></tr></thead><tbody>{"".join(rows)}</tbody></table></details>')
    return "".join(sections)


def federal_names(group):
    return " · ".join(x["nameEn"] for x in group if x["federal"]) or "No entry"


def write_map(stage, tool, metrics):
    snapshot = json.loads((stage / "data/canada.json").read_text())
    years = dates_by_year(snapshot)
    year = min(years, key=lambda y: abs(int(y) - int(snapshot["retrievedAt"][:4])))
    day, group = next(((d, g) for d, g in years[year].items() if any(x["nameEn"] == "Family Day" for x in g)),
                      next(iter(years[year].items())))
    path = stage / "canadian-holiday-map.html"
    page = path.read_text()
    options = "".join(f'<option{" selected" if value == year else ""}>{value}</option>' for value in years)
    regions = ", ".join(f"{code} — {name}" for code, name, *_ in TILES)
    values = dict(TITLE=TITLE, DESCRIPTION=DESCRIPTION, METRICS=metrics, YEARS=options, DAY=day,
                  DATE_TITLE=pretty(day), TILES=tile_map(group, jurisdiction_sources(years)), LEGEND=record_list(group),
                  FEDERAL=escape(federal_names(group)), RECORDS=source_records(years), REGIONS=regions,
                  CAPTURED=escape(snapshot["retrievedAt"][:10]))
    for key, value in values.items():
        page = page.replace("{{" + key + "}}", value)
    path.write_text(add_search_metadata(page, {**tool, "title": TITLE, "description": DESCRIPTION,
                                              "url": tool["url"] + path.name}))
