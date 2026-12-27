export const email = "syedz4inbukhari@gmail.com";
export const linkedin = "https://www.linkedin.com/in/abid-een";
export const github = "https://github.com/abid-een";

export const industries = [
  {
    name: "Healthcare",
    text: "Patient records that have to match, because every visit adds another one.",
  },
  {
    name: "Logistics",
    text: "Fleets send data from the road all day. It helps once it’s in one place and in order.",
  },
  {
    name: "Manufacturing",
    text: "Orders, parts and finished goods, counted the same way from the first station to the last.",
  },
  {
    name: "Fintech",
    text: "Payments and balances, where every figure has to trace back to a transaction.",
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
  {
    name: "Stream",
    text: "Synthetic bank payments arrive one by one through Kafka, the way real ones would.",
  },
  {
    name: "Bronze",
    text: "Every record is saved exactly as it came, so nothing is lost and any step can be run again.",
  },
  {
    name: "Silver",
    text: "Duplicates come out, account numbers are masked, and bad records wait in a side queue.",
  },
  {
    name: "Gold",
    text: "What’s left becomes tables that show which payments are late, failing or unusual.",
  },
];

export const earlier: { cover: "forecast" | "ratings"; title: string; text: string; href: string }[] = [
  {
    cover: "forecast",
    title: "Walmart sales forecasting",
    text: "6,435 weekly sales records from 45 stores, with a 12-week SARIMA forecast",
    href: "https://github.com/abid-een/Walmart-Sales-Prediction",
  },
  {
    cover: "ratings",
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
