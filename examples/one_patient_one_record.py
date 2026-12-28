"""Finds which made-up registrations belong to the same person, and builds one record from them.

Run it with: python3 examples/one_patient_one_record.py
It needs nothing but Python. Every name, date and number is made up.
"""

import sqlite3

DATA = """
CREATE TABLE entry (id INTEGER PRIMARY KEY, seen TEXT, name TEXT, born TEXT, phone TEXT);
INSERT INTO entry VALUES
    (1, '2026-01-14', 'Ahmed Khan',  '1988-05-12', '5550104417'),
    (2, '2026-06-03', 'AHMAD KHAN',  NULL,         '5550104417'),
    (3, '2026-08-21', 'Khan, Ahmed', '1988-05-12', NULL),
    (4, '2026-08-22', 'Ahmed Khan',  '1961-11-30', '5550109020'),  -- same name, another person
    (5, '2026-09-02', 'Sara Khan',   '1990-02-17', '5550104417');  -- same phone, another person
"""

# Two of three details must agree, and no detail may contradict: a birth date that differs always wins.
PAIRS = """
SELECT * FROM (
  SELECT a.id AS first, b.id AS second,
         name_key(a.name) = name_key(b.name)  AS same_name,
         coalesce(a.born = b.born, 0)         AS same_birthday,
         coalesce(a.phone = b.phone, 0)       AS same_phone
  FROM entry a
  JOIN entry b ON a.id < b.id
  WHERE coalesce(a.born = b.born, 1)
) AS pair
WHERE same_name + same_birthday + same_phone >= 2
"""


def name_key(name):
    """The same key for 'Ahmed Khan', 'AHMAD KHAN' and 'Khan, Ahmed': consonants only, words in order."""
    words = name.lower().replace(",", " ").split()
    return " ".join(sorted(word[0] + "".join(c for c in word[1:] if c not in "aeiou") for word in words))


def groups(ids, pairs):
    """Joins pairs into groups, so 1-2 and 1-3 become one person."""
    leader = {i: i for i in ids}

    def find(i):
        while leader[i] != i:
            i = leader[i]
        return i

    for a, b in pairs:
        leader[find(b)] = find(a)
    result = {}
    for i in ids:
        result.setdefault(find(i), []).append(i)
    return list(result.values())


def main():
    db = sqlite3.connect(":memory:")
    db.create_function("name_key", 1, name_key)
    db.executescript(DATA)
    pairs = db.execute(PAIRS).fetchall()
    for a, b, name, born, phone in pairs:
        why = [word for word, same in (("name", name), ("birthday", born), ("phone", phone)) if same]
        print(f"{a} and {b} match on {' and '.join(why)}")
    entries = {row[0]: row for row in db.execute("SELECT * FROM entry")}
    print(f"{len(entries)} entries, {len(groups(entries, [p[:2] for p in pairs]))} people")
    for ids in groups(entries, [p[:2] for p in pairs]):
        # The fullest entry leads, and the newest breaks a tie. The others fill its gaps.
        ranked = sorted((entries[i] for i in ids), key=lambda e: (sum(v is not None for v in e), e[1]), reverse=True)
        name, born, phone = (next((e[k] for e in ranked if e[k]), None) for k in (2, 3, 4))
        print(f"keep {name}, born {born}, phone {phone}, from entries {ids}")


if __name__ == "__main__":
    main()
