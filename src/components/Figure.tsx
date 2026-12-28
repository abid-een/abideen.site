import type { FigureKind } from "@/lib/content";

/** Small looping illustration for each kind of work, animated in CSS. */
export function Figure({ kind }: { kind: FigureKind }) {
  if (kind === "app") {
    return (
      <div className="figure app" aria-hidden="true">
        <div>
          <span>Order 118</span>
          <span>Order 119</span>
          <span>Order 120</span>
        </div>
      </div>
    );
  }
  if (kind === "api") {
    return (
      <div className="figure api" aria-hidden="true">
        <span>GET /orders</span>
        <span>200 OK, 3 orders</span>
      </div>
    );
  }
  if (kind === "erp") {
    return (
      <div className="figure erp" aria-hidden="true">
        {["Order", "Delivery", "Invoice", "Paid"].map((name) => <span key={name}>{name}</span>)}
      </div>
    );
  }
  return (
    <div className="figure migrate" aria-hidden="true">
      {["INV-1042", "INV-1043", "INV-1044"].map((id) => <span key={id}>{id}</span>)}
    </div>
  );
}
