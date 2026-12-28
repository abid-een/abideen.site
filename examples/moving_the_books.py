"""Moves a made-up set of books from an old accounting export into a new database.

Run it with: python3 examples/moving_the_books.py
It needs nothing but Python. Every customer and amount is made up.
"""

import random
import sqlite3
from datetime import datetime
from decimal import Decimal

SCHEMA = """
CREATE TABLE customer (name TEXT PRIMARY KEY);
CREATE TABLE invoice (
    old_id TEXT PRIMARY KEY,              -- the key that makes a second run safe
    customer TEXT NOT NULL REFERENCES customer,
    posted_on TEXT NOT NULL,
    paise INTEGER NOT NULL                -- whole paise, so no rounding errors
);
CREATE TABLE rejected (old_id TEXT PRIMARY KEY, reason TEXT NOT NULL);
"""


def old_export(count=1200):
    """An export with the usual mess: spaces, capitals, day-first dates, Dr and Cr, and repeats."""
    dice = random.Random(7)
    names = [f"{a} {b}" for a in ("Acme", "Noor", "Delta", "Kaveri") for b in ("Traders", "Foods", "Motors", "Textiles", "Steel")]
    rows = []
    for n in range(count):
        name = dice.choice(names)
        rows.append({
            "id": f"INV-{n:05}",
            "customer": dice.choice([name, name.upper(), f"  {name} "]),
            "date": f"{dice.randint(1, 28):02}/{dice.randint(4, 12):02}/26",
            "amount": f"{Decimal(dice.randint(10_000, 9_000_000)) / 100:,.2f} {'Cr' if dice.random() < 0.06 else 'Dr'}",
        })
    rows[90]["date"] = "31/02/26"
    rows[455]["amount"] = ""
    rows[803]["customer"] = ""
    return rows + dice.sample(rows[:80], 25)


def clean(row):
    """Turns one old row into the new shape, or raises ValueError with the reason."""
    customer = " ".join(row["customer"].split()).title()
    if not customer:
        raise ValueError("no customer")
    try:
        # The old system writes the day first. Saying so here is what keeps 03/04 in April.
        day = datetime.strptime(row["date"], "%d/%m/%y").date().isoformat()
    except ValueError:
        raise ValueError(f"impossible date {row['date']}") from None
    if not row["amount"]:
        raise ValueError("no amount")
    number, side = row["amount"].replace(",", "").split()
    paise = int(Decimal(number) * 100)
    return row["id"], customer, day, paise if side == "Dr" else -paise


def load(db, rows):
    """Loads every row it can. Returns how many were new, already there, and rejected."""
    good, bad = [], {}
    for row in rows:
        try:
            good.append(clean(row))
        except ValueError as reason:
            bad[row["id"]] = str(reason)
    with db:  # one transaction: all of it, or none of it
        db.executemany("INSERT OR IGNORE INTO customer VALUES (?)", {(name,) for _, name, _, _ in good})
        before = db.total_changes
        db.executemany("INSERT OR IGNORE INTO invoice VALUES (?, ?, ?, ?)", good)
        new = db.total_changes - before
        db.executemany("INSERT OR REPLACE INTO rejected VALUES (?, ?)", bad.items())
    return new, len(good) - new, len(bad)


def main():
    rows = old_export()
    db = sqlite3.connect(":memory:")
    db.execute("PRAGMA foreign_keys = ON")
    db.executescript(SCHEMA)
    print(f"read       {len(rows)} rows")
    for run in ("first run", "second run"):
        new, there, bad = load(db, rows)
        print(f"{run:<10} {new} new, {there} already there, {bad} rejected")
    for old_id, reason in db.execute("SELECT * FROM rejected ORDER BY old_id"):
        print(f"rejected   {old_id}: {reason}")

    # Add up the old file on its own, without the loader's cleaning, and compare.
    old = {}
    for row in rows:
        if row["amount"] and row["customer"] and row["date"] != "31/02/26":
            number, side = row["amount"].split()
            old[row["id"]] = Decimal(number.replace(",", "")) * (1 if side == "Dr" else -1)
    count, paise = db.execute("SELECT count(*), sum(paise) FROM invoice").fetchone()
    print(f"old total  {len(old)} invoices, {sum(old.values()):,.2f}")
    print(f"new total  {count} invoices, {Decimal(paise) / 100:,.2f}")
    assert len(old) == count and sum(old.values()) == Decimal(paise) / 100


if __name__ == "__main__":
    main()
