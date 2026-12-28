"""Turns badly structured legal records into clean rows, and joins the ones that describe the same case.

Run it with: python3 examples/one_case_one_shape.py
It needs nothing but Python. Every case, name and number is made up.
"""

import json
import re
import sqlite3
from datetime import datetime
from html.parser import HTMLParser

# Three sources say similar things in three ways: other field names, other dates, and HTML inside the JSON.
RAW = [
    ("A", '{"caseNo": "CS/104/2025", "parties": "Rao vs. Mehta Traders", "filed": "14-03-2025", "status": "PENDING"}'),
    ("B", '{"case": {"ref": "<b>C.S. No. 104 of 2025</b>", "title": "<p>RAO&nbsp;<i>v/s</i> <span>MEHTA TRADERS</span></p>",'
          ' "dates": "<ul><li>Filed: <span><b>March 14, 2025</b></span></li></ul>"}, "stage": "<div><span>Disposed</span></div>"}'),
    ("C", '{"number": "CS 211/2025", "title": "Iyer Vs Khan &amp; Sons", "filing_date": "2025-06-02", "state": "pending"}'),
    ("A", '{"caseNo": "CS/211/2025", "parties": "Iyer vs. Khan & Sons", "filed": "02-06-2025", "status": "PENDING"}'),
    ("B", '{"case": {"ref": "<b>C.S. No. 98 of 2024</b>", "title": "<p>Das <i>v/s</i> Pillai</p>",'
          ' "dates": "<ul><li>Filed: <span><b>soon</b></span></li></ul>"}, "stage": "<div><span>Pending</span></div>"}'),
]

# Where each source keeps each field of ours. A new source needs a new entry here, and no new code.
MAP = {
    "A": {"number": "caseNo", "title": "parties", "filed_on": "filed", "status": "status"},
    "B": {"number": "case.ref", "title": "case.title", "filed_on": "case.dates", "status": "stage"},
    "C": {"number": "number", "title": "title", "filed_on": "filing_date", "status": "state"},
}
DATES = ("%d-%m-%Y", "%B %d, %Y", "%Y-%m-%d")


class Text(HTMLParser):
    """Collects the words and drops the tags, however deep the words sit."""

    def __init__(self):
        super().__init__()
        self.words = []

    def handle_data(self, data):
        self.words.append(data)


def plain(value):
    reader = Text()
    reader.feed(value)
    reader.close()
    return " ".join(" ".join(reader.words).split())


def dig(record, path):
    for key in path.split("."):
        record = record[key]
    return record


def case_number(text):
    """CS/104/2025 and C.S. No. 104 of 2025 are the same case."""
    number, year = re.findall(r"\d+", text)
    return f"CS-{int(number)}-{year}"


def date(text):
    text = text.removeprefix("Filed: ")
    for shape in DATES:
        try:
            return datetime.strptime(text, shape).date().isoformat()
        except ValueError:
            continue
    raise ValueError(f"unknown date '{text}'")


def clean(source, text):
    record = json.loads(text)
    value = {field: plain(dig(record, path)) for field, path in MAP[source].items()}
    title = re.sub(r"\s+v(?:s\.?|/s)\s+", " v ", value["title"], flags=re.I).title().replace(" V ", " v ")
    return case_number(value["number"]), title, date(value["filed_on"]), value["status"].lower(), source


def main():
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE entry (number TEXT, title TEXT, filed_on TEXT, status TEXT, source TEXT)")
    print(f"in         {len(RAW)} records from {len(MAP)} sources")
    for source, text in RAW:
        try:
            db.execute("INSERT INTO entry VALUES (?, ?, ?, ?, ?)", clean(source, text))
        except ValueError as reason:
            print(f"set aside  source {source}: {reason}")
    rows = db.execute("""
        SELECT number, min(title), min(filed_on), count(*), group_concat(DISTINCT status),
               count(DISTINCT title) + count(DISTINCT filed_on) - 2 AS clashes
        FROM entry GROUP BY number ORDER BY number""").fetchall()
    for number, title, filed_on, entries, status, clashes in rows:
        assert clashes == 0, number
        print(f"case       {number} | {title} | {filed_on} | from {entries} records")
        if "," in status:
            print(f"check      {number}: sources disagree, {' or '.join(sorted(status.split(',')))}")
    print(f"out        {len(rows)} cases")


if __name__ == "__main__":
    main()
