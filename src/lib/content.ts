export const email = "syedz4inbukhari@gmail.com";
export const linkedin = "https://www.linkedin.com/in/abid-een";
export const github = "https://github.com/abid-een";

export const industries: { name: string; job?: string; text: string; project?: string }[] = [
  {
    name: "Healthcare",
    job: "Patient master data",
    text: "I looked after patient records in MySQL: which entries describe the same person, and which details are right.",
    project: "one-patient-one-record",
  },
  {
    name: "Logistics",
    job: "Fleet and freight",
    text: "Trips, routes, fuel, repairs and freight bills for a trucking business, built on Frappe and ERPNext, with a Flutter app for the drivers.",
    project: "trucks-on-the-road",
  },
  {
    name: "Manufacturing",
    job: "Stock and orders",
    text: "A smaller part of my work: keeping track of inventory and orders.",
  },
  {
    name: "Fintech",
    job: "Data migration",
    text: "I wrote Python scripts that moved financial data out of accounting software and into Frappe, for several projects.",
    project: "moving-the-books",
  },
  {
    name: "Legal",
    job: "Cleaning and master data",
    text: "Scattered legal records with dates in three formats and values buried in HTML. I cleaned them and mapped them to one set of tables.",
    project: "one-case-one-shape",
  },
];

/** Each domain is one tray in the 3D picture. */
export const stack: { name: string; text: string; items: string[] }[] = [
  { name: "Data engineering", text: "Migration scripts in Python, master data in MySQL, and slow queries rewritten to run faster", items: ["Python", "SQL", "MySQL", "pandas"] },
  { name: "Big data, learning now", text: "For my payments project: Kafka brings payments in, PySpark and Delta Lake clean and store them, Airflow runs the weekly load", items: ["PySpark", "Delta Lake", "Databricks", "Airflow", "Kafka"] },
  { name: "App development", text: "Flutter for the app on the phone, Django for its database, sign-in and API", items: ["Flutter", "Django"] },
  { name: "Business systems", text: "ERPNext for accounts, stock and orders, HRMS for staff and payroll, and my own forms and scripts in Frappe", items: ["Frappe", "ERPNext"] },
  { name: "Everyday tools", text: "Git for every change, Docker to run the same database and services on any computer", items: ["Git", "Docker"] },
];

export type FigureKind = "app" | "api" | "erp" | "migrate";

export const services: { kind: FigureKind; title: string; text: string; tools: string }[] = [
  {
    kind: "app",
    title: "Mobile apps",
    text: "One Flutter codebase for Android, iPhone and the web. I’ve built one for truck drivers that marks attendance by location.",
    tools: "Flutter, Firebase Cloud Messaging",
  },
  {
    kind: "api",
    title: "The backend behind them",
    text: "A Django project with the database, user accounts, an API for the app, and admin screens where your team edits the data.",
    tools: "Django, Python, SQL",
  },
  {
    kind: "erp",
    title: "Business systems",
    text: "ERPNext and HRMS set up for how you sell, keep accounts and pay staff. Where they don’t fit, I add forms and automatic steps in Frappe.",
    tools: "Frappe, ERPNext, HRMS",
  },
  {
    kind: "migrate",
    title: "Moving old data in",
    text: "Customers, invoices and balances from your old software, loaded in the right order and checked against the old totals.",
    tools: "Python, SQL",
  },
];

export type StoryName = "payments" | "records" | "patients" | "cases" | "fleet" | "clinic";

export type Project = {
  slug: string;
  story: StoryName;
  title: string;
  line: string;
  status: string;
  facts: { title: string; text: string }[];
  steps: { name: string; text: string }[];
  sample: string;
  /** Code shown here comes from the examples folder, which really runs. */
  chapters: { title: string; text: string[]; code?: { caption: string; text: string; href?: string }; list?: { title: string; text: string }[]; table?: { caption: string; head: string[]; rows: string[][] } }[];
};

export const projects: Project[] = [
  {
    slug: "moving-the-books",
    story: "records",
    title: "Moving the books",
    line: "A company changes its accounting software. Its history has to come along.",
    status: "Done at work",
    facts: [
      { title: "What moved", text: "Financial data, for several projects" },
      { title: "From and to", text: "Accounting software into Frappe" },
      { title: "Built with", text: "Python, SQL, Frappe" },
    ],
    steps: [
      { name: "Read", text: "The old system exports text: names in capitals, dates like 03/04/26, and amounts that end in Dr or Cr." },
      { name: "Match", text: "Every column gets a place in the new system, and every value gets one format, such as 2026-04-03 for a date." },
      { name: "Load", text: "Customers and accounts go in first, because every invoice points back to them." },
      { name: "Check", text: "Count the invoices and add up the amounts on both sides. The move is finished when both numbers agree." },
    ],
    sample: "Each block is one made-up record",
    chapters: [
      {
        title: "New software starts empty",
        text: [
          "On the first morning with a new system, people still need last year’s invoices and today’s balances. Typing them in again isn’t an option, and a wrong balance is worse than a missing one.",
        ],
      },
      {
        title: "What I did",
        text: [
          "I wrote Python scripts that took financial data out of accounting software and put it into business systems built on Frappe. I did this for several projects.",
          "The companies and their figures stay private, so the records on this page are made up.",
        ],
      },
      {
        title: "Two systems, two ways to say the same thing",
        text: ["Most of the work is translation. The old system and the new one rarely store a date, a name or an amount in the same way."],
        table: {
          caption: "One made-up invoice, before and after",
          head: ["Field", "Old system", "New system"],
          rows: [
            ["Customer", "ACME TRADERS ", "Acme Traders"],
            ["Date", "03/04/26", "2026-04-03"],
            ["Amount", "12,500.00 Dr", "12500.00"],
            ["Status", "O", "Unpaid"],
          ],
        },
      },
      {
        title: "A small version you can run",
        text: [
          "This script makes 1,200 messy invoices, moves them into an empty database and checks the result. I run it twice on purpose, because real moves stop halfway and have to start again.",
        ],
        code: {
          caption: "What it prints",
          text: `read       1225 rows
first run  1197 new, 25 already there, 3 rejected
second run 0 new, 1222 already there, 3 rejected
rejected   INV-00090: impossible date 31/02/26
rejected   INV-00455: no amount
rejected   INV-00803: no customer
old total  1197 invoices, 46,423,911.20
new total  1197 invoices, 46,423,911.20`,
          href: "https://github.com/abid-een/abideen.site/blob/main/examples/moving_the_books.py",
        },
      },
      {
        title: "How it stays correct",
        text: [],
        list: [
          { title: "Customers go in before invoices", text: "The database refuses an invoice whose customer doesn’t exist, so the order isn’t optional." },
          { title: "The old invoice number is the key", text: "The second run finds all 1,222 rows already there and adds nothing." },
          { title: "Dates are read day first", text: "03/04/26 is 3 April here. A tool that guesses could make it 4 March, and both look correct." },
          { title: "Amounts are whole paise", text: "Adding decimals thousands of times drifts by small amounts. Whole numbers don’t." },
          { title: "Bad rows are listed with a reason", text: "Someone who knows the customer can fix three rows by hand. Nobody can fix rows that vanished." },
        ],
      },
    ],
  },
  {
    slug: "one-patient-one-record",
    story: "patients",
    title: "One patient, one record",
    line: "The same person, registered three times under three spellings. Which entry is right?",
    status: "Done at work",
    facts: [
      { title: "What I looked after", text: "Patient and customer records" },
      { title: "Industry", text: "Healthcare" },
      { title: "Built with", text: "SQL, MySQL" },
    ],
    steps: [
      { name: "Collect", text: "Entries come from different desks and different days: 28 of them here, for far fewer people." },
      { name: "Compare", text: "Two of three details have to agree: name, birth date and phone number. One that contradicts rules the match out." },
      { name: "Decide", text: "In each group, the entry with the most details filled in leads, and the newest breaks a tie. The others fill its gaps." },
      { name: "Keep one", text: "28 entries become 8 patients, and each one keeps a list of the entries it came from." },
    ],
    sample: "Each card is one made-up entry",
    chapters: [
      {
        title: "A small typo splits a person in two",
        text: [
          "Someone registers in January as Ahmed Khan and comes back in June as Ahmad Khan. Now half of their history sits under each name, and nobody sees the whole of it.",
        ],
      },
      {
        title: "What I did",
        text: [
          "I looked after master data, which means the core records that everything else in a business refers to. For me those were mostly patients and customers.",
          "Patient data is private, so every name on this page is made up.",
        ],
      },
      {
        title: "Three entries, one person",
        text: ["No single column settles it. Name and phone link the first two entries. Name and birth date link the third."],
        table: {
          caption: "Made-up entries, and the record they become",
          head: ["Entry", "Name", "Born", "Phone"],
          rows: [
            ["January", "Ahmed Khan", "12 May 1988", "…4417"],
            ["June", "AHMAD KHAN", "", "…4417"],
            ["August", "Khan, Ahmed", "12 May 1988", ""],
            ["Kept", "Ahmed Khan", "12 May 1988", "…4417"],
          ],
        },
      },
      {
        title: "The rule, in SQL",
        text: [
          "Spelling changes, so names are compared by a key made of their consonants. Ahmed Khan, AHMAD KHAN and Khan, Ahmed all get the same one.",
          "The first WHERE does the careful part. A birth date that differs always rules the match out, even when the name is the same.",
        ],
        code: {
          caption: "Finding pairs that describe one person",
          text: `SELECT * FROM (
  SELECT a.id AS first, b.id AS second,
         name_key(a.name) = name_key(b.name)  AS same_name,
         coalesce(a.born = b.born, 0)         AS same_birthday,
         coalesce(a.phone = b.phone, 0)       AS same_phone
  FROM entry a
  JOIN entry b ON a.id < b.id
  WHERE coalesce(a.born = b.born, 1)
) AS pair
WHERE same_name + same_birthday + same_phone >= 2`,
          href: "https://github.com/abid-een/abideen.site/blob/main/examples/one_patient_one_record.py",
        },
      },
      {
        title: "Two entries it must not merge",
        text: ["I added two traps to the made-up data. The script finds 3 people in 5 entries, and leaves both of these alone."],
        list: [
          { title: "Another Ahmed Khan, born in 1961", text: "Same name, different birthday. Joining him to the first one would mix two medical histories, which is worse than a duplicate." },
          { title: "Sara Khan, on the same phone number", text: "Families share phones. A phone number on its own proves nothing." },
        ],
      },
    ],
  },
  {
    slug: "one-case-one-shape",
    story: "cases",
    title: "One case, one shape",
    line: "Legal records arrive in every format there is. A database wants exactly one.",
    status: "Done at work",
    facts: [
      { title: "What I cleaned", text: "Legal records from scattered places" },
      { title: "What was wrong", text: "Three date formats, and HTML inside JSON" },
      { title: "Built with", text: "Python, SQL" },
    ],
    steps: [
      { name: "Collect", text: "The records are scattered, and each source has its own field names and its own idea of a date." },
      { name: "Unwrap", text: "Some values sit two or three HTML tags deep, inside JSON. The tags come off and the words stay." },
      { name: "Map", text: "Every field moves to its column in the existing tables: number, title, date and status." },
      { name: "Keep one", text: "Two sources can describe one case. Nine records here become five cases." },
    ],
    sample: "Each group of four plates is one made-up record",
    chapters: [
      {
        title: "Readable for people, useless for a database",
        text: [
          "14-03-2025, March 14, 2025 and 2025-03-14 are the same day. Anyone can see that, but a database that stores them as text sorts them wrongly and finds only one of the three.",
        ],
      },
      {
        title: "What I did",
        text: [
          "The legal data I worked with was scattered and badly structured. Dates came in three formats. Sometimes a JSON field held a piece of HTML, with the real value two or three tags deep.",
          "I cleaned the values, brought them to one standard and mapped them to the tables we already had. Then I did the same master data work as with patients, so that entries about the same thing became one record.",
          "The real records stay private, so every case on this page is made up.",
        ],
      },
      {
        title: "Two sources, one row",
        text: ["Both describe the same case, and hardly a character matches."],
        table: {
          caption: "Made-up records, and the row they become",
          head: ["Source", "Number", "Title", "Filed"],
          rows: [
            ["A", "CS/104/2025", "Rao vs. Mehta Traders", "14-03-2025"],
            ["B", "<b>C.S. No. 104 of 2025</b>", "<p>RAO <i>v/s</i> …", "<li>Filed: <span><b>March 14, 2025…"],
            ["Kept", "CS-104-2025", "Rao v Mehta Traders", "2025-03-14"],
          ],
        },
      },
      {
        title: "The mapping is data, not code",
        text: ["Each source has a short list that says where it keeps each field. A new source needs a new list, and the cleaning stays the same for all of them."],
        table: {
          caption: "Where each source keeps our four fields",
          head: ["Our column", "Source A", "Source B", "Source C"],
          rows: [
            ["number", "caseNo", "case.ref", "number"],
            ["title", "parties", "case.title", "title"],
            ["filed_on", "filed", "case.dates", "filing_date"],
            ["status", "status", "stage", "state"],
          ],
        },
      },
      {
        title: "A small version you can run",
        text: ["Five made-up records from three sources go in. Two cases come out, along with two things a person should look at."],
        code: {
          caption: "What it prints",
          text: `in         5 records from 3 sources
set aside  source B: unknown date 'soon'
case       CS-104-2025 | Rao v Mehta Traders | 2025-03-14 | from 2 records
check      CS-104-2025: sources disagree, disposed or pending
case       CS-211-2025 | Iyer v Khan & Sons | 2025-06-02 | from 2 records
out        2 cases`,
          href: "https://github.com/abid-een/abideen.site/blob/main/examples/one_case_one_shape.py",
        },
      },
      {
        title: "Rules that keep it honest",
        text: [],
        list: [
          { title: "Read the tags, don’t cut them", text: "An HTML parser finds the words at any depth, and turns &amp; back into &. Cutting text at fixed places breaks when a tag is added." },
          { title: "Only known dates pass", text: "Three formats are on the list. Anything else is set aside with its reason, because a guessed date looks exactly like a real one." },
          { title: "The case number is the key", text: "CS/104/2025 and C.S. No. 104 of 2025 both become CS-104-2025, so the two entries meet." },
          { title: "Disagreements stay visible", text: "One source says pending and the other says disposed. The script reports it and doesn’t pick a winner." },
        ],
      },
    ],
  },
  {
    slug: "trucks-on-the-road",
    story: "fleet",
    title: "Trucks on the road",
    line: "One order becomes a truck, a driver, a route, a pile of papers and a bill.",
    status: "Done at work",
    facts: [
      { title: "What it covers", text: "Trips, freight, fuel, repairs and drivers" },
      { title: "Used on", text: "The office computer and the driver’s phone" },
      { title: "Built with", text: "Frappe, ERPNext, HRMS, Flutter, FCM" },
    ],
    steps: [
      { name: "Book", text: "An order becomes a trip, with a truck, a driver, a route and a lorry receipt for the goods." },
      { name: "Load", text: "Loading is recorded before the truck leaves, and unloading when it arrives." },
      { name: "Drive", text: "The driver works from a phone app. It handles deliveries, and sends the location along with the attendance." },
      { name: "Settle", text: "Freight comes in, and fuel and repairs go out. Put together, they show what a truck really earns." },
    ],
    sample: "Each crate is one made-up order",
    chapters: [
      {
        title: "Everyone asks about the same truck",
        text: [
          "The customer wants to know where the goods are. Accounts wants the freight amount. The workshop wants to know when the truck was last repaired, and HR wants to know if the driver worked on Sunday.",
          "When each of them keeps a separate register, four people have four answers. This system keeps one.",
        ],
      },
      {
        title: "Where the data came from",
        text: ["The client moves goods through several branches. Its name stays private."],
        list: [
          { title: "Live data from the site", text: "What was happening now, as it was entered." },
          { title: "The internal CRM", text: "Who the customer is, and what was agreed with them." },
          { title: "Branches that work differently", text: "Each branch had its own routes and its own way of doing things. One system had to hold all of them and still give one answer." },
        ],
      },
      {
        title: "What I worked on",
        text: [],
        list: [
          { title: "Trips and routes", text: "Setting the route, appointing the driver, and following the delivery." },
          { title: "LR and GDM", text: "The papers that travel with the goods. An LR, or lorry receipt, says who sent what to whom." },
          { title: "Loading, unloading and freight", text: "What went on, what came off, and what the customer pays for the trip." },
          { title: "Fuel and maintenance", text: "What each truck uses, and what has been repaired." },
          { title: "Customers and staff", text: "A CRM for the customers. HR and Indian payroll for the drivers and the office." },
          { title: "The driver’s app", text: "Deliveries, attendance with the phone’s location, and notifications." },
        ],
      },
      {
        title: "Eight reports from the same data",
        text: ["The people running the business don’t ask for tables. They ask questions, and I worked on the reports that answer these."],
        table: {
          caption: "Each report, and the question behind it",
          head: ["Report", "Question"],
          rows: [
            ["Profit per trip", "Did this trip earn anything after fuel and other costs?"],
            ["Fuel per truck", "Which truck burns more than it should?"],
            ["Freight by branch and route", "Where does the money come from?"],
            ["Unpaid freight", "Which customers still owe us, and how much?"],
            ["Late and pending deliveries", "What should have arrived by now?"],
            ["Repairs per truck", "What does each truck cost to keep, and when is its next service?"],
            ["Drivers", "Who came to work, and how many trips did each one drive?"],
            ["Truck status", "Which trucks are free, loading or on the road right now?"],
          ],
        },
      },
      {
        title: "Which tool does which job",
        text: ["ERPNext already knows invoices and customers, and HRMS already knows staff. The trucking parts were built for this business on Frappe, the framework under both."],
        table: {
          caption: "The parts of the system",
          head: ["Part", "Built on"],
          rows: [
            ["Trips, routes, LR, GDM, freight", "Frappe"],
            ["Customers and accounts", "ERPNext"],
            ["Drivers, attendance", "HRMS"],
            ["Salaries", "india_payroll"],
            ["Driver’s app", "Flutter"],
            ["Notifications to the phone", "Firebase Cloud Messaging (FCM)"],
          ],
        },
      },
      {
        title: "A small pipeline you can run",
        text: [
          "Trips, fuel bills and phone locations are three separate lists, and none of them names the others properly. This example takes 200 made-up trips and turns the three lists into one table of what each trip earned.",
        ],
        code: {
          caption: "What it prints",
          text: `in         200 trips, 202 fuel bills, 2194 locations
fuel       198 bills kept
check      B031, Truck 01: 992 litres is more than a tank holds
check      T031: no fuel bill
check      T089: no fuel bill
check      T045: sheet says 590 km, phone saw 236 km
out        200 trips, freight 4,780,275, fuel 1,770,831
checked    every fuel bill counted exactly once`,
        },
      },
      {
        title: "The join that matters",
        text: ["A fuel bill names the truck, but not the trip. The time it was filled says which trip it belongs to."],
        code: {
          caption: "Matching bills to trips by time",
          text: `SELECT t.trip, t.truck, t.km,
       round(t.tonnes * t.rate)       AS freight,
       coalesce(sum(f.rupees), 0)     AS fuel,
       round(t.km / sum(f.litres), 1) AS km_per_litre
FROM raw_trip t
LEFT JOIN fuel f
  ON f.truck = t.truck
 AND f.filled_at BETWEEN t.left_at AND t.back_at
GROUP BY t.trip, t.truck, t.km, t.tonnes, t.rate`,
          href: "https://github.com/abid-een/abideen.site/blob/main/examples/trucks_on_the_road.py",
        },
      },
      {
        title: "Mistakes it finds",
        text: ["I hid four kinds of mistake in the made-up data. A total that looks right can still be built on all of them."],
        list: [
          { title: "A bill typed in twice", text: "Three bills appear two times. The bill number decides, so each one counts once." },
          { title: "A decimal point too far", text: "992 litres won’t fit in the tank. The bill goes on a list for a person to check, and trip T031 shows no fuel until then." },
          { title: "A bill nobody handed in", text: "A trip with no fuel looks like the best trip of the month. A LEFT JOIN keeps it visible, so someone can ask." },
          { title: "A phone that died on the way", text: "The trip sheet says 590 km and the phone saw 236. Either one could be wrong, so it’s shown and not corrected." },
        ],
      },
    ],
  },
  {
    slug: "one-clinic-platform",
    story: "clinic",
    title: "The whole clinic, connected",
    line: "A visit to the doctor also means a pharmacy and a lab. This platform covers all three, and gives the patient a view of their own.",
    status: "Freelance, in progress",
    facts: [
      { title: "What it is", text: "A clinic management platform (SaaS)" },
      { title: "Runs on", text: "Web, Android and iPhone" },
      { title: "Built with", text: "Django, Flutter, ERPNext, HRMS" },
    ],
    steps: [
      { name: "Book", text: "It starts with an appointment at the clinic." },
      { name: "Work", text: "The clinic, the pharmacy and the diagnostic lab each get their own part of the platform." },
      { name: "Connect", text: "What the three of them do is about the same person, so it’s kept around the patient." },
      { name: "Open", text: "Patients have their own portal, in a browser, on Android or on iPhone." },
    ],
    sample: "Each tile is made up",
    chapters: [
      {
        title: "One illness, three counters",
        text: [
          "Someone sees a doctor, buys the medicine next door and has blood taken across the street. Each place writes down its own part, and the patient carries the paper from one to the next.",
        ],
      },
      {
        title: "What I’m building",
        text: [
          "A platform that clinics, pharmacies and diagnostic labs subscribe to. It’s freelance work and still in progress, so the client’s name and the screens stay private for now.",
        ],
        table: {
          caption: "Who uses which part",
          head: ["Part", "Who it’s for"],
          rows: [
            ["Appointments", "Clinics"],
            ["Pharmacy", "Pharmacies"],
            ["Diagnostics", "Labs"],
            ["Patient portal", "Patients"],
            ["Platform portal and HR", "The company that runs the platform"],
          ],
        },
      },
      {
        title: "Many clinics, one platform",
        text: [
          "The platform is multitenant. Every clinic, pharmacy and lab uses the same software, and each one has to see its own data and nobody else’s.",
          "That decides how the data is handled everywhere. A query that forgets to ask whose record this is would show one clinic’s patients to another, so the question can’t be left to memory.",
        ],
      },
      {
        title: "Two systems, on purpose",
        text: [],
        list: [
          { title: "Django and Flutter for the product", text: "This is the part clinics and patients will open every day. Django holds the data and the rules, and Flutter shows it." },
          { title: "ERPNext and HRMS for the company", text: "This one is separate from the product. The team behind the platform needs its own portal and its own HR. ERPNext already does that well, so there’s no reason to write it again." },
        ],
      },
      {
        title: "One app, three places",
        text: ["The same Flutter code becomes the website, the Android app and the iPhone app. A new screen is written once and reaches everybody."],
      },
    ],
  },
  {
    slug: "payments-lakehouse",
    story: "payments",
    title: "Payments lakehouse",
    line: "Following a bank payment from the moment it’s made to the report that says it went wrong.",
    status: "Building from January 2027",
    facts: [
      { title: "Data", text: "IBM’s synthetic payments and Saudi Central Bank reports" },
      { title: "Runs on", text: "Docker first, then Azure Databricks" },
      { title: "Built with", text: "Kafka, PySpark, Delta Lake, Airflow, Azure Databricks" },
    ],
    steps: [
      { name: "Stream", text: "A small program reads a file of made-up payments and sends them to Kafka one by one, the way a bank’s systems would." },
      { name: "Bronze", text: "Every payment is saved exactly as it came, plus the time it arrived. This table is never edited." },
      { name: "Silver", text: "One row per payment. Repeats come out, account numbers are masked, and broken records go to a side table with the reason." },
      { name: "Gold", text: "One table of payments, joined to accounts, banks and dates. Reports read from here and nowhere else." },
    ],
    sample: "Each coin is one made-up payment",
    chapters: [
      {
        title: "A payment can go wrong quietly",
        text: [
          "A payment can arrive twice, arrive late or never arrive. Somebody at the bank has to notice, and they can only notice what the data shows them.",
          "This project builds that view from start to finish. It also flags payments that look like money laundering, because that’s a question every bank has to answer.",
        ],
      },
      {
        title: "Two sources, kept apart",
        text: ["Real bank data is private, so the payments are synthetic. A second source adds real spending figures, and the two never mix in one table."],
        list: [
          { title: "IBM anti-money-laundering data", text: "Synthetic payments, with a tag on the ones that are laundering. The tags make it possible to check whether a flag was right." },
          { title: "Saudi Central Bank reports", text: "Public weekly card spending by city and type of shop, loaded on a schedule with Airflow." },
        ],
      },
      {
        title: "What each table holds",
        text: ["This is the design. The column names may change once the code meets the data."],
        table: {
          caption: "Tables, from raw to ready",
          head: ["Table", "One row is", "Holds"],
          rows: [
            ["bronze.payments", "One message from Kafka", "The original text, and when it arrived"],
            ["silver.payments", "One payment", "Key, time, banks, masked accounts, amount, currency, laundering tag"],
            ["silver.rejected", "One broken message", "The original text, and why it was refused"],
            ["gold.fact_payment", "One payment", "Amount, and links to account, bank and date"],
            ["gold.card_spending", "One city, sector and week", "Number of card sales and their value"],
          ],
        },
      },
      {
        title: "Decisions I made before writing code",
        text: [],
        list: [
          { title: "Every payment gets one key", text: "The file has no payment number, so the key is a hash of the time, both accounts, the amount and the currency. If the same payment is sent again, it lands on the same key." },
          { title: "I count how often keys clash", text: "Two real payments could match on all of that within one minute. A check reports how many do, so the rule can be corrected if it’s too strict." },
          { title: "Raw data is never edited", text: "Mistakes in later steps can be fixed by running them again from Bronze." },
          { title: "Bad records wait to one side", text: "One broken record doesn’t stop the other payments, and nothing is thrown away silently." },
          { title: "Account numbers are masked early", text: "People who read the reports never see a full account number." },
        ],
      },
      {
        title: "What finished means",
        text: ["The code goes public when the whole pipeline runs. I’ll publish what I measure, including anything that turned out slower than I hoped."],
        list: [
          { title: "Run any week again", text: "The totals stay the same and no payment appears twice." },
          { title: "Three slow queries, made faster", text: "With the times before and after." },
          { title: "A three-minute walkthrough", text: "A video that follows one payment through every step." },
        ],
      },
    ],
  },
];

export const history = [
  { title: "Freelance", text: "A clinic platform in Django and Flutter, and business systems on Frappe and ERPNext" },
  { title: "Audenberg Technologies, Kalaburagi", text: "Python pipelines, financial data migration, customer, patient and legal master data, a transport system, MySQL query tuning, and Frappe development" },
  { title: "Master of Computer Applications", text: "Sharnbasva University, August 2024" },
  { title: "Bachelor of Commerce", text: "Gulbarga University, November 2022" },
  { title: "Postgraduate executive certificate in data science and AI", text: "IIT Roorkee" },
];
