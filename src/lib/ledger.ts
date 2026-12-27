// Made-up records shown on the sheets. The totals add up from one sheet to the next.
export const raw = [
  { cells: ["Ahmed Khan", "riyadh", "03/11/26", "1,250.00"], to: 0 },
  { cells: ["KHAN AHMED", "RUH", "2026-11-03", "SAR 1250"], to: 0 },
  { cells: ["Sara Ali", "Jeddah", "5 Nov", "840"], to: 1 },
  { cells: ["omar  saleh", "Riyadh", "06.11.2026", "2100.0"], to: 2 },
  { cells: ["ahmed khan", "Riyadh", "3-Nov-26", "1250"], to: 0 },
  { cells: ["S. ALI", "JED", "05/11/2026", "840.00"], to: 1 },
  { cells: ["Lina Noor", "jeddah", "2026/11/07", "1,460"], to: 3 },
  { cells: ["Yusuf N", "Dammam", "n/a", "975"], to: 4 },
  { cells: ["Yusuf Nasser", "DMM", "08/11/26", "975.00"], to: 4 },
];

export const clean = [
  { cells: ["C-01", "Ahmed Khan", "Riyadh", "2026-11-03", "1,250"], to: 0 },
  { cells: ["C-02", "Sara Ali", "Jeddah", "2026-11-05", "840"], to: 1 },
  { cells: ["C-03", "Omar Saleh", "Riyadh", "2026-11-06", "2,100"], to: 0 },
  { cells: ["C-04", "Lina Noor", "Jeddah", "2026-11-07", "1,460"], to: 1 },
  { cells: ["C-05", "Yusuf Nasser", "Dammam", "2026-11-08", "975"], to: 2 },
];

export const totals = [
  { city: "Riyadh", amount: 3350 },
  { city: "Jeddah", amount: 2300 },
  { city: "Dammam", amount: 975 },
];

export type Payment = {
  id: string;
  account: string;
  amount: string;
  status: "Paid" | "Late" | "Failed";
  problem?: "copy" | "bad";
};

export const payments: Payment[] = [
  { id: "P-301", account: "4402 7718 0935", amount: "1,250", status: "Paid" },
  { id: "P-302", account: "4402 1186 5520", amount: "840", status: "Late" },
  { id: "P-302", account: "4402 1186 5520", amount: "840", status: "Late", problem: "copy" },
  { id: "P-303", account: "4402 9051 3374", amount: "2,100", status: "Paid" },
  { id: "P-304", account: "4402 6627 1408", amount: "-", status: "Failed", problem: "bad" },
  { id: "P-305", account: "4402 3390 8816", amount: "1,460", status: "Paid" },
  { id: "P-306", account: "4402 5273 6041", amount: "975", status: "Failed" },
];
