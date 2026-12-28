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

export type FigureKind = "migrate" | "pipeline" | "merge" | "query";

export const work: { kind: FigureKind; title: string; text: string; tools: string }[] = [
  {
    kind: "pipeline",
    title: "Build pipelines",
    text: "I write pipelines that carry data from one system to the next.",
    tools: "Python, SQL",
  },
  {
    kind: "migrate",
    title: "Move data",
    text: "When a business changes software, I write the scripts that bring its old records across.",
    tools: "Python, SQL",
  },
  {
    kind: "merge",
    title: "Manage master data",
    text: "I look after the core records a business runs on, such as its customers and patients.",
    tools: "SQL, MySQL",
  },
  {
    kind: "query",
    title: "Speed up queries",
    text: "I rework slow queries so that applications get their data back sooner.",
    tools: "MySQL",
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
    text: "Predicts the next 12 weeks of sales from 6,435 weekly records across 45 stores, using a SARIMA model.",
    href: "https://github.com/abid-een/Walmart-Sales-Prediction",
  },
  {
    cover: "ratings",
    title: "Netflix recommendations",
    text: "Suggests films from past ratings. I cleaned 24 million ratings with pandas and trained an SVD model on a sample of 100,000.",
    href: "https://github.com/abid-een/Netflix-Recommendation-System",
  },
];

export const history = [
  { title: "Audenberg Technologies, Kalaburagi", text: "Data engineering and software development" },
  { title: "Master of Computer Applications", text: "Sharnbasva University, August 2024" },
  { title: "Bachelor of Commerce", text: "Gulbarga University, November 2022" },
  { title: "Postgraduate executive certificate in data science and AI", text: "IIT Roorkee" },
];

export const skills = [
  { title: "Languages", text: "Python, SQL" },
  { title: "Databases", text: "MySQL" },
  { title: "Tools", text: "Git, Docker, pandas" },
  { title: "Learning now", text: "PySpark, Delta Lake, Databricks, Airflow, Kafka" },
];
