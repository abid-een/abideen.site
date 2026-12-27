export const email = "syedz4inbukhari@gmail.com";
export const linkedin = "https://www.linkedin.com/in/abid-een";
export const github = "https://github.com/abid-een";

export const stages = [
  {
    title: "It starts as a mess",
    text: "Exports, old systems, spreadsheets. The same customer three times, and dates in four formats.",
  },
  {
    title: "Then it gets checked",
    text: "Records run through a Python pipeline. The ones that fail a rule go to a side queue, where someone can look at them.",
  },
  {
    title: "It gets a shape",
    text: "Clean records settle into tables that join properly, with one trusted version of each customer.",
  },
  {
    title: "And it answers questions",
    text: "Now a query comes back quickly, and the number on the report is one people can trust.",
  },
];

export type FigureKind = "migrate" | "pipeline" | "merge" | "query";

export const work: { kind: FigureKind; title: string; text: string }[] = [
  {
    kind: "migrate",
    title: "Data migration",
    text: "Scripts that moved financial data from accounting software into a business management system, across multiple projects.",
  },
  {
    kind: "pipeline",
    title: "Python pipelines",
    text: "Pipelines written in Python that carry data from one system to the next.",
  },
  {
    kind: "merge",
    title: "Master data",
    text: "Looking after the core records a business runs on, mainly its customers.",
  },
  {
    kind: "query",
    title: "SQL optimization",
    text: "Reworking MySQL queries so applications get their data back faster.",
  },
];

export const lakehouse = [
  { name: "Kafka", text: "Synthetic bank payments arrive as a stream" },
  { name: "Bronze", text: "Every record is kept exactly as it came" },
  { name: "Silver", text: "Duplicates removed, account numbers masked" },
  { name: "Gold", text: "Tables built for fast analysis" },
];

export const earlier = [
  {
    title: "Walmart sales forecasting",
    text: "6,435 weekly sales records from 45 stores, with a 12-week SARIMA forecast",
    href: "https://github.com/abid-een/Walmart-Sales-Prediction",
  },
  {
    title: "Netflix recommendations",
    text: "24 million ratings cleaned with pandas, then an SVD model trained on a sample of 100,000",
    href: "https://github.com/abid-een/Netflix-Recommendation-System",
  },
];

export const education = [
  { title: "Master of Computer Applications", text: "Sharnbasva University, August 2024" },
  { title: "Bachelor of Commerce", text: "Gulbarga University, November 2022" },
  { title: "Postgraduate executive certificate in data science and AI", text: "IIT Roorkee" },
];
