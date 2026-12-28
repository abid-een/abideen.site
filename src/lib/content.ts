export const email = "syedz4inbukhari@gmail.com";
export const linkedin = "https://www.linkedin.com/in/abid-een";
export const github = "https://github.com/abid-een";

export const industries: { name: string; job?: string; text: string }[] = [
  {
    name: "Healthcare",
    job: "Master data",
    text: "I looked after patient records, so that each person has one correct entry.",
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
    text: "I wrote scripts that moved financial data from accounting software into a business management system.",
  },
];

/** Each domain is one metal and one tray in the 3D picture. */
export const stack: { name: string; text: string; metal: number; items: string[] }[] = [
  { name: "Data engineering", text: "Collects, cleans and moves data so that people can trust it", metal: 0xf2ad35, items: ["Python", "SQL", "MySQL", "pandas"] },
  { name: "Big data, learning now", text: "Handles data that is too large or too fast for one computer", metal: 0x3a3d45, items: ["PySpark", "Delta Lake", "Databricks", "Airflow", "Kafka"] },
  { name: "App development", text: "Mobile apps and the servers behind them", metal: 0xc4713a, items: ["Flutter", "Django"] },
  { name: "Business systems", text: "Keeps a company’s accounts, orders and stock in one place", metal: 0xc9d2df, items: ["Frappe", "ERPNext"] },
  { name: "Everyday tools", text: "Tracks every change and makes code run the same everywhere", metal: 0x6f8fc4, items: ["Git", "Docker"] },
];

export type FigureKind = "app" | "api" | "erp" | "migrate";

export const services: { kind: FigureKind; title: string; text: string; tools: string }[] = [
  {
    kind: "app",
    title: "Mobile apps",
    text: "One Flutter app that runs on both Android and iPhone.",
    tools: "Flutter",
  },
  {
    kind: "api",
    title: "The backend behind them",
    text: "The database, sign-in, admin screens and API that the app talks to.",
    tools: "Django, Python, SQL",
  },
  {
    kind: "erp",
    title: "Business systems",
    text: "ERPNext shaped around how a company sells, buys and keeps its accounts, with custom parts built on Frappe.",
    tools: "Frappe, ERPNext",
  },
  {
    kind: "migrate",
    title: "Moving old data in",
    text: "Scripts that bring years of records out of the old software and into the new one.",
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
  chapters: { title: string; text: string[]; list?: { title: string; text: string }[]; table?: { caption: string; head: string[]; rows: string[][] } }[];
};

export const projects: Project[] = [
  {
    slug: "moving-the-books",
    story: "records",
    title: "Moving the books",
    line: "A company changes its accounting software. Its history has to come along.",
    status: "Done at work",
    facts: [
      { title: "Type", text: "Work, for several projects" },
      { title: "Industry", text: "Fintech" },
      { title: "Built with", text: "Python, SQL, Frappe" },
    ],
    steps: [
      { name: "Read", text: "Everything comes out of the old system in whatever shape it was stored." },
      { name: "Match", text: "Each record finds its place in the new layout: customers, accounts, invoices and payments." },
      { name: "Load", text: "Customers and accounts go in first, because every invoice points back to them." },
      { name: "Check", text: "Count both sides. The move is finished when the old system and the new one agree." },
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
        title: "Where these moves go wrong",
        text: [],
        list: [
          { title: "Order", text: "An invoice can’t be saved before the customer it belongs to." },
          { title: "Dates", text: "03/04 is March in one system and April in another, and both look correct." },
          { title: "Running it twice", text: "A script that stops halfway has to be able to start again without adding the same invoice a second time." },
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
      { title: "Type", text: "Work" },
      { title: "Industry", text: "Healthcare" },
      { title: "Built with", text: "SQL, MySQL" },
    ],
    steps: [
      { name: "Collect", text: "Entries come from different desks and different days, and some describe the same person." },
      { name: "Compare", text: "Names, birth dates and phone numbers show which entries belong together." },
      { name: "Decide", text: "In each group, the most complete and most recent entry leads. The others fill its gaps." },
      { name: "Keep one", text: "Each patient ends up with one record that everyone can rely on." },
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
        text: ["No single column settles it. The phone number links the first two, and the birth date links the third."],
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
        title: "Why it needs care",
        text: [],
        list: [
          { title: "Merging too much", text: "Two people can share a name and a birthday. Joining them by mistake is worse than leaving a duplicate." },
          { title: "Merging too little", text: "Strict rules leave the same person in the system twice." },
          { title: "It never ends", text: "New entries arrive every day, so the rules have to keep running after the first clean-up." },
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
      { title: "Type", text: "Personal project" },
      { title: "Industry", text: "Fintech" },
      { title: "Built with", text: "Kafka, PySpark, Delta Lake, Airflow, Azure Databricks" },
    ],
    steps: [
      { name: "Stream", text: "Made-up bank payments arrive one by one through Kafka, the way real ones would." },
      { name: "Bronze", text: "Every record is saved exactly as it came, so nothing is lost and any step can be run again." },
      { name: "Silver", text: "Duplicates come out, account numbers are masked, and bad records wait in a side queue." },
      { name: "Gold", text: "What’s left becomes tables that show which payments are late, failing or unusual." },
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
        title: "Decisions I made before writing code",
        text: [],
        list: [
          { title: "Every payment gets one key", text: "If the same payment is sent again, it lands on the same key and is never counted twice." },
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
  { title: "Audenberg Technologies, Kalaburagi", text: "Data engineering and software development" },
  { title: "Master of Computer Applications", text: "Sharnbasva University, August 2024" },
  { title: "Bachelor of Commerce", text: "Gulbarga University, November 2022" },
  { title: "Postgraduate executive certificate in data science and AI", text: "IIT Roorkee" },
];
