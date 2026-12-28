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
    job: "Fleet data",
    text: "I worked with data from companies that run vehicle fleets.",
  },
  {
    name: "Manufacturing",
    text: "I worked with data from manufacturing companies.",
  },
  {
    name: "Fintech",
    job: "Data migration",
    text: "I wrote Python scripts that moved financial data out of accounting software and into Frappe, for several projects.",
    project: "moving-the-books",
  },
];

/** Each domain is one tray in the 3D picture. */
export const stack: { name: string; text: string; items: string[] }[] = [
  { name: "Data engineering", text: "Migration scripts in Python, master data in MySQL, and slow queries rewritten to run faster", items: ["Python", "SQL", "MySQL", "pandas"] },
  { name: "Big data, learning now", text: "For my payments project: Kafka brings payments in, PySpark and Delta Lake clean and store them, Airflow runs the weekly load", items: ["PySpark", "Delta Lake", "Databricks", "Airflow", "Kafka"] },
  { name: "App development", text: "Flutter for the app on the phone, Django for its database, sign-in and API", items: ["Flutter", "Django"] },
  { name: "Business systems", text: "ERPNext for accounts, sales and stock, with custom forms and scripts written in Frappe", items: ["Frappe", "ERPNext"] },
  { name: "Everyday tools", text: "Git for every change, Docker to run the same database and services on any computer", items: ["Git", "Docker"] },
];

export type FigureKind = "app" | "api" | "erp" | "migrate";

export const services: { kind: FigureKind; title: string; text: string; tools: string }[] = [
  {
    kind: "app",
    title: "Mobile apps",
    text: "One Flutter codebase that gives you both the Android and the iPhone app, connected to your own server.",
    tools: "Flutter",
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
    text: "ERPNext set up for how you sell, buy and keep accounts. Where it doesn’t fit, I add forms, reports and automatic steps in Frappe.",
    tools: "Frappe, ERPNext",
  },
  {
    kind: "migrate",
    title: "Moving old data in",
    text: "Customers, invoices and balances from your old software, loaded in the right order and checked against the old totals.",
    tools: "Python, SQL",
  },
];

export type StoryName = "payments" | "records" | "patients";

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
  { title: "Freelance", text: "Flutter apps, Django backends, Frappe and ERPNext" },
  { title: "Audenberg Technologies, Kalaburagi", text: "Python pipelines, financial data migration, customer and patient master data, MySQL query tuning, and Frappe development" },
  { title: "Master of Computer Applications", text: "Sharnbasva University, August 2024" },
  { title: "Bachelor of Commerce", text: "Gulbarga University, November 2022" },
  { title: "Postgraduate executive certificate in data science and AI", text: "IIT Roorkee" },
];
