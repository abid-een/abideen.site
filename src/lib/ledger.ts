// Made-up payments for the project section.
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
