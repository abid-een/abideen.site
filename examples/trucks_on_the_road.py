"""A small pipeline: raw trips, fuel bills and phone locations in, one table of what each trip earned out.

Run it with: python3 examples/trucks_on_the_road.py
It needs nothing but Python. Every truck, trip and amount is made up.
"""

import random
import sqlite3
from math import asin, cos, radians, sin, sqrt

SCHEMA = """
CREATE TABLE raw_trip     (trip TEXT, truck TEXT, km INTEGER, tonnes REAL, rate INTEGER, left_at TEXT, back_at TEXT);
CREATE TABLE raw_fuel     (bill TEXT, truck TEXT, filled_at TEXT, litres REAL, rupees INTEGER);
CREATE TABLE raw_location (trip TEXT, seen_at TEXT, lat REAL, lon REAL);

-- One bill can be typed in twice, so the bill number decides. Impossible amounts go to a list, not to the bin.
CREATE VIEW fuel AS
    SELECT bill, truck, min(filled_at) AS filled_at, max(litres) AS litres, max(rupees) AS rupees
    FROM raw_fuel WHERE litres BETWEEN 1 AND 400 GROUP BY bill, truck;
CREATE VIEW fuel_to_check AS
    SELECT DISTINCT bill, truck, litres FROM raw_fuel WHERE litres NOT BETWEEN 1 AND 400;

-- A fuel bill names the truck, not the trip. The time it was filled says which trip it belongs to.
CREATE VIEW trip_result AS
    SELECT t.trip, t.truck, t.km,
           round(t.tonnes * t.rate)                       AS freight,
           coalesce(sum(f.rupees), 0)                     AS fuel,
           round(t.tonnes * t.rate) - coalesce(sum(f.rupees), 0) AS left_over,
           round(t.km / sum(f.litres), 1)                 AS km_per_litre
    FROM raw_trip t
    LEFT JOIN fuel f ON f.truck = t.truck AND f.filled_at BETWEEN t.left_at AND t.back_at
    GROUP BY t.trip, t.truck, t.km, t.tonnes, t.rate;
"""


def make_data(db):
    """200 trips by 10 trucks, with the mistakes that people and phones make."""
    dice = random.Random(21)
    trips, fuel, places = [], [], []
    for n in range(200):
        trip, truck = f"T{n + 1:03}", f"Truck {n % 10 + 1:02}"
        day = n // 10 + 1
        km = dice.randrange(180, 620, 10)
        trips.append((trip, truck, km, dice.randrange(80, 160) / 10, dice.randrange(1500, 2600, 50),
                      f"2026-03-{day:02} 05:00", f"2026-03-{day:02} 23:00"))
        litres = round(km / dice.uniform(3.6, 4.6), 1)
        fuel.append((f"B{n + 1:03}", truck, f"2026-03-{day:02} 07:30", litres, round(litres * 90)))
        # The phone reports its place every so often while the truck drives in a straight line north.
        for step in range(11):
            places.append((trip, f"2026-03-{day:02} {6 + step:02}:00", 17.33 + km / 111.19 * step / 10, 76.83))
    fuel += [fuel[i] for i in (12, 57, 140)]                       # typed in twice
    fuel[30] = (*fuel[30][:3], fuel[30][3] * 10, fuel[30][4])      # a decimal point too far
    del fuel[88]                                                   # never handed in
    places = [p for p in places if p[0] != "T045" or p[1][11:13] < "11"]  # the phone died on the way
    db.executemany("INSERT INTO raw_trip VALUES (?, ?, ?, ?, ?, ?, ?)", trips)
    db.executemany("INSERT INTO raw_fuel VALUES (?, ?, ?, ?, ?)", fuel)
    db.executemany("INSERT INTO raw_location VALUES (?, ?, ?, ?)", places)


def distance(lat1, lon1, lat2, lon2):
    """Kilometres between two places on the globe."""
    a, b = radians(lat1), radians(lat2)
    h = sin((b - a) / 2) ** 2 + cos(a) * cos(b) * sin(radians(lon2 - lon1) / 2) ** 2
    return 2 * 6371 * asin(sqrt(h))


def short_trips(db):
    """Trips where the phone saw much less road than the trip sheet says."""
    seen, last = {}, {}
    for trip, lat, lon in db.execute("SELECT trip, lat, lon FROM raw_location ORDER BY trip, seen_at"):
        if trip in last:
            seen[trip] = seen.get(trip, 0) + distance(*last[trip], lat, lon)
        last[trip] = lat, lon
    return [(t, km, round(seen.get(t, 0))) for t, km in db.execute("SELECT trip, km FROM raw_trip") if seen.get(t, 0) < km * 0.9]


def main():
    db = sqlite3.connect(":memory:")
    db.executescript(SCHEMA)
    make_data(db)
    one = lambda sql: db.execute(sql).fetchone()
    print("in         %d trips, %d fuel bills, %d locations" % one(
        "SELECT (SELECT count(*) FROM raw_trip), (SELECT count(*) FROM raw_fuel), (SELECT count(*) FROM raw_location)"))
    print("fuel       %d bills kept" % one("SELECT count(*) FROM fuel"))
    for bill, truck, litres in db.execute("SELECT * FROM fuel_to_check"):
        print(f"check      {bill}, {truck}: {litres:,.0f} litres is more than a tank holds")
    for (trip,) in db.execute("SELECT trip FROM trip_result WHERE fuel = 0"):
        print(f"check      {trip}: no fuel bill")
    for trip, km, seen in short_trips(db):
        print(f"check      {trip}: sheet says {km} km, phone saw {seen} km")
    print("out        %d trips, freight %s, fuel %s" % tuple(
        f"{v:,.0f}" if i else v for i, v in enumerate(one("SELECT count(*), sum(freight), sum(fuel) FROM trip_result"))))

    # The joins must not lose or double anything: every kept bill is in exactly one trip.
    assert one("SELECT sum(fuel) FROM trip_result") == one("SELECT sum(rupees) FROM fuel")
    assert one("SELECT count(*) FROM trip_result") == one("SELECT count(*) FROM raw_trip")
    print("checked    every fuel bill counted exactly once")


if __name__ == "__main__":
    main()
