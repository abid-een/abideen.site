import type { CSSProperties } from "react";
import { payments } from "@/lib/ledger";

const results = [
  { name: "Paid", count: 3 },
  { name: "Late", count: 1 },
  { name: "Failed", count: 1 },
];

/** Sample payments that go from a loose stream to a clean table to a result, following the active step. */
export function PaymentBoard() {
  let kept = 0;
  return (
    <div className="board" aria-hidden="true">
      <div className="rows">
        {payments.map((payment, i) => (
          <div
            key={i}
            className={`payment ${payment.problem ?? ""}`}
            style={{ "--i": i, "--to": payment.problem ? 6 : kept++, "--s": Math.sin(i * 4.3).toFixed(2) } as CSSProperties}
          >
            <span>{payment.id}</span>
            <span className="account">
              <span>{payment.account}</span>
              <span>•••• {payment.account.slice(-4)}</span>
            </span>
            <span>{payment.amount}</span>
            <span data-status={payment.status}>{payment.status}</span>
          </div>
        ))}
        <p className="queue">Side queue</p>
      </div>
      <div className="results">
        {results.map((result) => (
          <div key={result.name}>
            <span>{result.name}</span>
            <i style={{ "--w": result.count / 3 } as CSSProperties} />
            <b>{result.count}</b>
          </div>
        ))}
      </div>
      <p className="sample">Sample data</p>
    </div>
  );
}
